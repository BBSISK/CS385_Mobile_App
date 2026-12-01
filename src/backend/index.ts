// src/backend/index.ts
/**
 * Picks the backend the app runs on, from EXPO_PUBLIC_BACKEND in .env.local:
 *   (not set) or "mock"   in-memory demo data (what the tests use)
 *   "firebase"            Firebase project from the EXPO_PUBLIC_FIREBASE_* settings
 *   "supabase"            the Supabase slot (not built yet)
 *
 * Only the chosen backend is loaded, so the mock and the tests never touch the Firebase SDK.
 */
import { mockBackend } from './mock';
import type { Backend } from './types';

export type { AppUser, Item, NewItem } from './types';
export { BackendError } from './types';

function chooseBackend(): Backend {
  switch (process.env.EXPO_PUBLIC_BACKEND) {
    case 'firebase':
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('./firebase').createFirebaseBackend();
    case 'supabase':
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('./supabase').createSupabaseBackend();
    default:
      return mockBackend;
  }
}

export const backend: Backend = chooseBackend();
