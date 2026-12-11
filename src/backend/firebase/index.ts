// src/backend/firebase/index.ts
/**
 * Firebase backend: Auth (email/password), Firestore (items, exchanges) and, if a bucket is
 * configured, Cloud Storage for photos. Only this folder imports the Firebase SDK.
 *
 * Firestore layout (see docs/backend.md and firestore.rules):
 *   items/{itemId}          a listing: Item fields + ownerId + createdAt (server time)
 *   swaps/{swapId}          a request and its progress: Swap fields (see src/lib/swaps.ts)
 *   exchanges/{swapId}      a completed swap: CompletedExchange fields
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseError, getApp, getApps, initializeApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteField,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import { Platform } from 'react-native';
import type { CompletedExchange } from '../../lib/ledger';
import { confirmHandOver, exchangeFor, Swap, SwapError } from '../../lib/swaps';
import {
  AdminOverview,
  AppUser,
  Backend,
  BackendError,
  formatUploaded,
  Item,
  ItemChanges,
  LiveCarbonFactor,
  NewItem,
  usernameFromEmail,
} from '../types';
import { readFirebaseConfig } from './config';

const {
  createUserWithEmailAndPassword,
  getAuth,
  initializeAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} = firebaseAuth;

/**
 * Region of our Cloud Functions. Must match REGION in functions/src/index.ts, or the app
 * won't find the function.
 */
export const FUNCTIONS_REGION = 'europe-west1';

/** Firebase error codes → messages a student can act on. */
const friendlyMessages: Record<string, string> = {
  'auth/invalid-email': 'That email address doesn’t look right.',
  'auth/missing-email': 'Enter your email address first.',
  'auth/invalid-credential': 'Email or password is wrong.',
  'auth/wrong-password': 'Email or password is wrong.',
  'auth/user-not-found': 'No account with that email. Create one first.',
  'auth/email-already-in-use': 'There’s already an account with that email. Log in instead.',
  'auth/weak-password': 'Use a password of at least 6 characters.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
  'permission-denied': 'You don’t have permission to do that. Are you signed in?',
  unavailable: 'Can’t reach the server. Check your internet and try again.',
  'functions/unauthenticated': 'Log in to see the live carbon factor.',
  'functions/not-found': 'The live carbon factor isn’t set up yet (Cloud Function not deployed).',
  'functions/unavailable': 'Can’t reach the server. Check your internet and try again.',
  'functions/internal': 'The live carbon factor isn’t available right now.',
  'functions/permission-denied': 'Only MintedMU admins can see this.',
};

function toBackendError(error: unknown): BackendError {
  if (error instanceof BackendError) return error;
  if (error instanceof SwapError) return new BackendError(error.message);
  if (error instanceof FirebaseError) {
    return new BackendError(
      friendlyMessages[error.code] ?? `Something went wrong (${error.code}).`,
    );
  }
  return new BackendError('Something went wrong. Please try again.');
}

function toAppUser(user: firebaseAuth.User | null): AppUser | null {
  if (!user) return null;
  const email = user.email ?? '';
  return { id: user.uid, email, username: usernameFromEmail(email) };
}

/**
 * On phones, keep people signed in between app launches with AsyncStorage. The function only
 * exists in Firebase's React Native build, which Metro picks; TypeScript sees the web types.
 */
function createAuth(app: ReturnType<typeof initializeApp>) {
  if (Platform.OS === 'web') return getAuth(app);
  const getReactNativePersistence = (
    firebaseAuth as unknown as {
      getReactNativePersistence: (storage: typeof AsyncStorage) => firebaseAuth.Persistence;
    }
  ).getReactNativePersistence;
  try {
    return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    return getAuth(app); // already initialised (e.g. after a fast refresh)
  }
}

export function createFirebaseBackend(): Backend {
  const config = readFirebaseConfig();
  const app = getApps().length ? getApp() : initializeApp(config);
  const auth = createAuth(app);
  const db = getFirestore(app);
  // Storage needs the Blaze plan. Without a bucket, listings with photos are refused (see below).
  const storage = config.storageBucket ? getStorage(app) : null;
  // Calls our `clothingFactor` Cloud Function, which calls Climatiq with the secret key.
  const clothingFactor = httpsCallable<void, LiveCarbonFactor>(
    getFunctions(app, FUNCTIONS_REGION),
    'clothingFactor',
  );
  // The admin dashboard's data. The function checks the caller's admin claim itself.
  const adminOverview = httpsCallable<void, AdminOverview>(
    getFunctions(app, FUNCTIONS_REGION),
    'adminOverview',
  );

  const wrap =
    <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
    async (...args: A): Promise<R> => {
      try {
        return await fn(...args);
      } catch (error) {
        throw toBackendError(error);
      }
    };

  return {
    name: 'firebase',

    auth: {
      currentUser: () => toAppUser(auth.currentUser),
      onAuthChange: (callback) => onAuthStateChanged(auth, (u) => callback(toAppUser(u))),
      signIn: wrap(async (email: string, password: string) => {
        const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
        return toAppUser(user)!;
      }),
      signUp: wrap(async (email: string, password: string) => {
        const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
        return toAppUser(user)!;
      }),
      signOut: wrap(() => signOut(auth)),
      resetPassword: wrap(async (email: string) => {
        try {
          // Firebase sends its own email with a link to a page where the student picks a new
          // password, so the app needs no reset screen of its own.
          await sendPasswordResetEmail(auth, email.trim());
        } catch (error) {
          // Don't reveal whether an account exists: treat "no such user" as sent.
          if ((error as { code?: string }).code === 'auth/user-not-found') return;
          throw error;
        }
      }),
    },

    items: {
      subscribe(onItems, onError) {
        const newestFirst = query(collection(db, 'items'), orderBy('createdAt', 'desc'));
        return onSnapshot(
          newestFirst,
          (snapshot) =>
            onItems(
              snapshot.docs.map((doc) => {
                const { createdAt, ...data } = doc.data();
                return {
                  ...(data as Omit<Item, 'id' | 'uploaded'>),
                  id: doc.id,
                  uploaded: formatUploaded((createdAt as Timestamp | null)?.toDate()),
                };
              }),
            ),
          (error) => onError(toBackendError(error)),
        );
      },
      create: wrap(async (newItem: NewItem, ownerId: string) => {
        // Firestore rejects `undefined` values, so drop empty optional fields.
        const data = Object.fromEntries(
          Object.entries(newItem).filter(([, value]) => value !== undefined),
        );
        const doc = await addDoc(collection(db, 'items'), {
          ...data,
          ownerId,
          createdAt: serverTimestamp(),
        });
        return { ...newItem, id: doc.id, ownerId, uploaded: 'Just now' };
      }),
      update: wrap(async (itemId: string, changes: ItemChanges) => {
        // Firestore rejects `undefined`, so a removed main photo is deleted from the document.
        await updateDoc(doc(db, 'items', itemId), {
          ...changes,
          description: changes.description ?? '',
          image: changes.image ?? deleteField(),
        });
      }),
    },

    photos: {
      upload: wrap(async (localUri: string, ownerId: string) => {
        if (!storage) {
          // Saving the phone's own file address would show a broken photo to everyone else.
          throw new BackendError(
            'Photo uploads aren’t set up on this version of the app. Remove the photos to list ' +
              'without them, or ask the team to set EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET.',
          );
        }
        const blob = await (await fetch(localUri)).blob();
        const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const fileRef = ref(storage, `items/${ownerId}/${name}`);
        await uploadBytes(fileRef, blob, { contentType: blob.type || 'image/jpeg' });
        return getDownloadURL(fileRef);
      }),
    },

    carbonFactors: {
      clothing: wrap(async () => (await clothingFactor()).data),
    },

    admin: {
      isAdmin: wrap(async () => {
        if (!auth.currentUser) return false;
        // true = fetch a fresh token, so a claim set after sign-in shows up straight away.
        const { claims } = await auth.currentUser.getIdTokenResult(true);
        return claims.admin === true;
      }),
      overview: wrap(async () => (await adminOverview()).data),
    },

    swaps: {
      subscribe(userId, onSwaps, onError) {
        // Firestore can't OR two fields in one listener the rules allow, so listen twice.
        const toSwap = (d: QueryDocumentSnapshot) => ({
          ...(d.data() as Omit<Swap, 'id'>),
          id: d.id,
        });
        let giving: Swap[] = [];
        let receiving: Swap[] = [];
        const send = () =>
          onSwaps([...giving, ...receiving].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        const fail = (error: unknown) => onError(toBackendError(error));
        const swaps = collection(db, 'swaps');
        const stopGiving = onSnapshot(
          query(swaps, where('giverId', '==', userId)),
          (snap) => {
            giving = snap.docs.map(toSwap);
            send();
          },
          fail,
        );
        const stopReceiving = onSnapshot(
          query(swaps, where('receiverId', '==', userId)),
          (snap) => {
            receiving = snap.docs.map(toSwap);
            send();
          },
          fail,
        );
        return () => {
          stopGiving();
          stopReceiving();
        };
      },
      create: wrap(async (newSwap: Omit<Swap, 'id'>) => {
        const data = Object.fromEntries(
          Object.entries(newSwap).filter(([, value]) => value !== undefined),
        );
        const ref = await addDoc(collection(db, 'swaps'), data);
        return { ...newSwap, id: ref.id };
      }),
      updateStatus: wrap(async (swap: Swap) => {
        await updateDoc(doc(db, 'swaps', swap.id), { status: swap.status });
      }),
      confirm: wrap((swapId: string, userId: string) =>
        // A transaction re-reads the swap, so two people confirming at once can't lose a tap.
        runTransaction(db, async (tx) => {
          const swapRef = doc(db, 'swaps', swapId);
          const snap = await tx.get(swapRef);
          if (!snap.exists()) throw new BackendError('That swap no longer exists.');
          const next = confirmHandOver(
            { ...(snap.data() as Omit<Swap, 'id'>), id: snap.id },
            userId,
          );

          tx.update(swapRef, {
            giverConfirmed: next.giverConfirmed,
            receiverConfirmed: next.receiverConfirmed,
            status: next.status,
            ...(next.completedAt ? { completedAt: next.completedAt } : {}),
          });
          if (next.status === 'completed') {
            // Same step: record the points and take the item off the market.
            const { id, ...exchange } = exchangeFor(next);
            tx.set(doc(db, 'exchanges', id), exchange);
            tx.update(doc(db, 'items', next.itemId), { status: 'Completed', swapId });
          }
          return next;
        }),
      ),
    },

    exchanges: {
      subscribe(onExchanges, onError) {
        return onSnapshot(
          collection(db, 'exchanges'),
          (snapshot) =>
            onExchanges(
              snapshot.docs.map((doc) => ({ ...(doc.data() as CompletedExchange), id: doc.id })),
            ),
          (error) => onError(toBackendError(error)),
        );
      },
    },
  };
}
