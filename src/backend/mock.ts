// src/backend/mock.ts
/**
 * In-memory backend: the app's behaviour before any real backend existed.
 * Used by the tests, and by Expo Go when EXPO_PUBLIC_BACKEND isn't set.
 * Everything resets when the app restarts.
 */
import { items as mockItems, user as mockUser } from '../constants/mockData';
import { completedExchanges } from '../constants/mockExchanges';
import type { CompletedExchange } from '../lib/ledger';
import { confirmHandOver, exchangeFor, Swap, SwapError } from '../lib/swaps';
import { CLOTHING_KG_CO2E_PER_KG } from '../lib/carbon';
import {
  AdminOverview,
  AppUser,
  Backend,
  BackendError,
  Item,
  NewItem,
  usernameFromEmail,
} from './types';

/** The demo student. Signing in with any email and password signs in as them... */
export const DEMO_USER: AppUser = {
  id: mockUser.username,
  email: `${mockUser.username}@mumail.ie`,
  username: mockUser.username,
};

/**
 * ...unless the email starts with another demo student's name, e.g. randomuser99@mumail.ie.
 * That lets you play both sides of a swap without a real backend.
 */
const OTHER_DEMO_STUDENTS = ['randomuser99', 'anotheruser03', 'imsosustainable'];

/** In the demo, the built-in student is also the admin, so the dashboard can be tried out. */
const DEMO_ADMIN_ID = DEMO_USER.id;

const photoOf = (itemId: string) => mockItems.find((i) => i.id === itemId)?.image;

/** Starter swaps so Wardrobe → Scheduled isn't empty in demo mode. */
const starterSwaps = (): Swap[] => [
  {
    id: 'swap-demo-1',
    itemId: '5',
    itemTitle: 'Running shorts',
    itemImage: photoOf('5'),
    subcategory: 'Bottoms',
    giverId: DEMO_USER.id,
    giverName: DEMO_USER.username,
    receiverId: 'randomuser99',
    receiverName: 'randomuser99',
    pickup: 'Sports Centre, 6pm on Thursdays',
    status: 'requested',
    giverConfirmed: false,
    receiverConfirmed: false,
    createdAt: '2026-12-02T09:00:00Z',
  },
  {
    id: 'swap-demo-2',
    itemId: '2',
    itemTitle: 'Rugby jersey',
    itemImage: photoOf('2'),
    subcategory: 'Tops',
    giverId: 'anotheruser03',
    giverName: 'anotheruser03',
    receiverId: DEMO_USER.id,
    receiverName: DEMO_USER.username,
    pickup: 'Library entrance, 5pm on Fridays',
    status: 'accepted',
    giverConfirmed: false,
    receiverConfirmed: false,
    createdAt: '2026-12-01T15:00:00Z',
  },
];

type Listener<T> = (value: T) => void;

function createMockBackend(): Backend & { reset(): void } {
  let items: Item[] = [...mockItems];
  let user: AppUser | null = DEMO_USER;
  let exchanges: CompletedExchange[] = [...completedExchanges];
  let swaps: Swap[] = starterSwaps();
  let swapCount = 0;

  const itemListeners = new Set<Listener<Item[]>>();
  const authListeners = new Set<Listener<AppUser | null>>();
  const exchangeListeners = new Set<Listener<CompletedExchange[]>>();
  const swapListeners = new Set<() => void>();

  const emitItems = () => itemListeners.forEach((l) => l(items));
  const emitAuth = () => authListeners.forEach((l) => l(user));
  const emitExchanges = () => exchangeListeners.forEach((l) => l(exchanges));
  const emitSwaps = () => swapListeners.forEach((l) => l());

  const nextId = () =>
    String(items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1);

  const signIn = async (email: string, password: string) => {
    if (!email.trim() || !password) throw new BackendError('Enter your email and password.');
    const name = usernameFromEmail(email.trim().toLowerCase());
    user = OTHER_DEMO_STUDENTS.includes(name)
      ? { id: name, email: email.trim(), username: name }
      : DEMO_USER;
    emitAuth();
    return user;
  };

  const findSwap = (id: string) => {
    const swap = swaps.find((s) => s.id === id);
    if (!swap) throw new BackendError('That swap no longer exists.');
    return swap;
  };
  const saveSwap = (swap: Swap) => {
    swaps = swaps.map((s) => (s.id === swap.id ? swap : s));
  };

  return {
    name: 'mock',

    auth: {
      currentUser: () => user,
      onAuthChange(callback) {
        authListeners.add(callback);
        callback(user);
        return () => authListeners.delete(callback);
      },
      signIn,
      signUp: signIn,
      // Demo accounts have no passwords, so there's nothing to email; just check the address.
      async resetPassword(email: string) {
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
          throw new BackendError('That email address doesn’t look right.');
        }
      },
      async signOut() {
        user = null;
        emitAuth();
      },
    },

    items: {
      subscribe(onItems) {
        itemListeners.add(onItems);
        onItems(items);
        return () => itemListeners.delete(onItems);
      },
      async create(newItem: NewItem, ownerId: string) {
        const item: Item = { ...newItem, id: nextId(), ownerId, uploaded: 'Just now' };
        items = [item, ...items];
        emitItems();
        return item;
      },
      async update(itemId, changes) {
        items = items.map((i) => (i.id === itemId ? { ...i, ...changes } : i));
        emitItems();
      },
    },

    // No file storage: the photo stays on the phone (fine, since demo data is never shared).
    photos: { upload: async (localUri) => localUri },

    exchanges: {
      subscribe(onExchanges) {
        exchangeListeners.add(onExchanges);
        onExchanges(exchanges);
        return () => exchangeListeners.delete(onExchanges);
      },
    },

    /** The demo has no Cloud Function, so it answers with the app's built-in factor. */
    carbonFactors: {
      async clothing() {
        return {
          kgCo2ePerKg: CLOTHING_KG_CO2E_PER_KG,
          provider: 'built-in',
          factorId: null,
          source: 'BEIS/DESNZ 2026 (built into the app)',
          year: null,
          fetchedAt: null,
          cached: false,
        };
      },
    },

    swaps: {
      subscribe(userId, onSwaps) {
        const send = () =>
          onSwaps(
            swaps
              .filter((s) => s.giverId === userId || s.receiverId === userId)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
          );
        swapListeners.add(send);
        send();
        return () => swapListeners.delete(send);
      },
      async create(newSwap) {
        swapCount += 1;
        const swap: Swap = { ...newSwap, id: `swap-${swapCount}` };
        swaps = [swap, ...swaps];
        emitSwaps();
        return swap;
      },
      async updateStatus(swap) {
        saveSwap({ ...findSwap(swap.id), status: swap.status });
        emitSwaps();
      },
      async confirm(swapId, userId) {
        try {
          const next = confirmHandOver(findSwap(swapId), userId);
          saveSwap(next);
          if (next.status === 'completed') {
            exchanges = [...exchanges, exchangeFor(next)];
            items = items.map((i) => (i.id === next.itemId ? { ...i, status: 'Completed' } : i));
            emitItems();
            emitExchanges();
          }
          emitSwaps();
          return next;
        } catch (error) {
          if (error instanceof SwapError) throw new BackendError(error.message);
          throw error;
        }
      },
    },

    admin: {
      async isAdmin() {
        return user?.id === DEMO_ADMIN_ID;
      },
      async overview(): Promise<AdminOverview> {
        if (user?.id !== DEMO_ADMIN_ID)
          throw new BackendError('Only MintedMU admins can see this.');
        const ids = [DEMO_USER.id, ...OTHER_DEMO_STUDENTS];
        return {
          generatedAt: new Date().toISOString(),
          users: ids.map((id, n) => ({
            id,
            email: `${id}@mumail.ie`,
            username: id,
            createdAt: `2026-10-0${n + 1}T09:00:00.000Z`,
            lastSignInAt: `2026-12-0${n + 1}T09:00:00.000Z`,
            disabled: false,
            admin: id === DEMO_ADMIN_ID,
          })),
          items: items.map((i) => ({
            id: i.id,
            title: i.title,
            subcategory: i.subcategory,
            status: i.status,
            ownerId: i.ownerId ?? DEMO_USER.id,
            ownerName: i.ownerName ?? DEMO_USER.username,
            createdAt: null,
            seed: false,
          })),
          swaps: swaps.map((s) => ({
            id: s.id,
            itemId: s.itemId,
            itemTitle: s.itemTitle,
            subcategory: s.subcategory,
            giverId: s.giverId,
            giverName: s.giverName,
            receiverId: s.receiverId,
            receiverName: s.receiverName,
            status: s.status,
            createdAt: s.createdAt,
            completedAt: s.completedAt ?? null,
          })),
          exchanges: [...exchanges].sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
        };
      },
    },

    /** Back to the starting data and signed in as the demo user. For tests. */
    reset() {
      items = [...mockItems];
      user = DEMO_USER;
      exchanges = [...completedExchanges];
      swaps = starterSwaps();
      swapCount = 0;
      emitItems();
      emitAuth();
      emitExchanges();
      emitSwaps();
    },
  };
}

export const mockBackend = createMockBackend();
