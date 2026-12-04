// src/api/auth.ts
/** Sign-in for screens. Works the same on every backend (see src/backend). */
import { useSyncExternalStore } from 'react';
import { backend, type AppUser } from '../backend';

interface AuthState {
  user: AppUser | null;
  /** False until the backend has said whether someone is signed in (Firebase takes a moment). */
  ready: boolean;
}

let state: AuthState = { user: null, ready: false };
const listeners = new Set<() => void>();

backend.auth.onAuthChange((user) => {
  state = { user, ready: true };
  listeners.forEach((listener) => listener());
});

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => state;

/** Which backend is running: "mock" means demo data with one built-in account. */
export const backendName = backend.name;

/** The signed-in user and the sign-in actions. */
export function useAuth() {
  const { user, ready } = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return {
    user,
    ready,
    signIn: backend.auth.signIn,
    signUp: backend.auth.signUp,
    signOut: backend.auth.signOut,
    resetPassword: backend.auth.resetPassword,
  };
}
