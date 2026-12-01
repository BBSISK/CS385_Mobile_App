// src/backend/mock.ts
/**
 * In-memory backend: the app's behaviour before any real backend existed.
 * Used by the tests, and by Expo Go when EXPO_PUBLIC_BACKEND isn't set.
 * Everything resets when the app restarts.
 */
import { items as mockItems, user as mockUser } from '../constants/mockData';
import { completedExchanges } from '../constants/mockExchanges';
import type { CompletedExchange } from '../lib/ledger';
import { AppUser, Backend, BackendError, Item, NewItem } from './types';

/** The demo student. Signing in with any email and password signs in as them. */
export const DEMO_USER: AppUser = {
  id: mockUser.username,
  email: `${mockUser.username}@mumail.ie`,
  username: mockUser.username,
};

type Listener<T> = (value: T) => void;

function createMockBackend(): Backend & { reset(): void } {
  let items: Item[] = [...mockItems];
  let user: AppUser | null = DEMO_USER;
  const itemListeners = new Set<Listener<Item[]>>();
  const authListeners = new Set<Listener<AppUser | null>>();

  const emitItems = () => itemListeners.forEach((l) => l(items));
  const emitAuth = () => authListeners.forEach((l) => l(user));

  const nextId = () =>
    String(items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1);

  const signIn = async (email: string, password: string) => {
    if (!email.trim() || !password) throw new BackendError('Enter your email and password.');
    user = DEMO_USER;
    emitAuth();
    return user;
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
    },

    // No file storage: the photo stays on the phone.
    photos: { upload: async (localUri) => localUri },

    exchanges: {
      subscribe(onExchanges: Listener<CompletedExchange[]>) {
        onExchanges(completedExchanges);
        return () => {};
      },
    },

    /** Back to the starting data and signed in as the demo user. For tests. */
    reset() {
      items = [...mockItems];
      user = DEMO_USER;
      emitItems();
      emitAuth();
    },
  };
}

export const mockBackend = createMockBackend();
