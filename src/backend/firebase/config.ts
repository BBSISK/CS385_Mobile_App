// src/backend/firebase/config.ts
import type { FirebaseOptions } from 'firebase/app';
import { BackendError } from '../types';

/**
 * Firebase settings come from .env.local (copy .env.example). These values are not secret:
 * they end up inside the app either way. What protects the data is firestore.rules.
 *
 * Each variable is written out in full because Expo only swaps in `process.env.EXPO_PUBLIC_*`
 * when the name appears literally in the code.
 */
export function readFirebaseConfig(): FirebaseOptions {
  const config = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    // Optional: leave empty unless the project is on the Blaze plan (needed for Storage).
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || undefined,
  };

  const missing = (['apiKey', 'authDomain', 'projectId', 'appId'] as const).filter(
    (key) => !config[key],
  );
  if (missing.length > 0) {
    throw new BackendError(
      `Firebase isn't set up: missing ${missing.join(', ')} in .env.local. See docs/backend.md.`,
    );
  }
  return config;
}
