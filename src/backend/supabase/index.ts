// src/backend/supabase/index.ts
/**
 * Supabase backend: NOT BUILT YET. This is the slot for it.
 *
 * To build it, implement each method below so it behaves like src/backend/firebase/index.ts
 * (same inputs, same outputs, same BackendError messages), then run the app with
 * EXPO_PUBLIC_BACKEND=supabase. Screens and hooks don't change.
 *
 * Suggested mapping (docs/backend.md has the full table):
 *   auth.signIn / signUp / signOut   supabase.auth.signInWithPassword / signUp / signOut
 *   auth.onAuthChange                supabase.auth.onAuthStateChange
 *   auth.resetPassword               supabase.auth.resetPasswordForEmail (plus a page that
 *                                    calls supabase.auth.updateUser({ password }))
 *   items.subscribe                  select from `items` order by created_at desc,
 *                                    then a realtime channel on `items` to re-send the list
 *   items.create                     insert into `items` (owner_id = auth.uid()) returning *
 *   items.update                     update `items` set … where id = ? (RLS: owner only)
 *   photos.upload                    supabase.storage.from('item-photos').upload(...)
 *   exchanges.subscribe              select from `exchanges` (+ realtime), or the
 *                                    `credit_ledger` table described in docs/carbon-data-spec.md
 *   swaps.*                          a `swaps` table; do `confirm` in one Postgres function
 *                                    (rpc) so the swap, exchange and item change together
 *
 * Convert snake_case columns to the camelCase fields in src/backend/types.ts here, so the rest
 * of the app never sees Supabase's shapes.
 */
import { Backend, BackendError } from '../types';

const notBuilt = (what: string) =>
  new BackendError(`The Supabase backend isn’t built yet (${what}). See docs/backend.md.`);

export function createSupabaseBackend(): Backend {
  return {
    name: 'supabase',
    auth: {
      currentUser: () => null,
      onAuthChange(callback) {
        callback(null);
        return () => {};
      },
      signIn: async () => {
        throw notBuilt('sign in');
      },
      signUp: async () => {
        throw notBuilt('create account');
      },
      signOut: async () => {},
      resetPassword: async () => {
        throw notBuilt('password reset');
      },
    },
    items: {
      subscribe(_onItems, onError) {
        onError(notBuilt('items'));
        return () => {};
      },
      create: async () => {
        throw notBuilt('listing an item');
      },
      update: async () => {
        throw notBuilt('editing a listing');
      },
    },
    photos: {
      upload: async () => {
        throw notBuilt('photo upload');
      },
    },
    exchanges: {
      subscribe(_onExchanges, onError) {
        onError(notBuilt('carbon ledger'));
        return () => {};
      },
    },
    swaps: {
      subscribe(_userId, _onSwaps, onError) {
        onError(notBuilt('swaps'));
        return () => {};
      },
      create: async () => {
        throw notBuilt('requesting a swap');
      },
      updateStatus: async () => {
        throw notBuilt('replying to a swap');
      },
      confirm: async () => {
        throw notBuilt('confirming a swap');
      },
    },
  };
}
