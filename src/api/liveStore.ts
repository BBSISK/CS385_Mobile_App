// src/api/liveStore.ts
import { useSyncExternalStore } from 'react';
import type { Unsubscribe } from '../backend/types';

export interface LiveState<T> {
  data: T;
  loading: boolean;
  error: Error | null;
}

/**
 * Turns a backend subscription (items, exchanges…) into something React screens can read.
 * Starts listening when the first screen needs it, and keeps one connection for the whole app.
 */
export function createLiveStore<T>(
  empty: T,
  start: (onData: (data: T) => void, onError: (error: Error) => void) => Unsubscribe,
) {
  let state: LiveState<T> = { data: empty, loading: true, error: null };
  let stop: Unsubscribe | null = null;
  const listeners = new Set<() => void>();

  const setState = (next: LiveState<T>) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  const connect = () => {
    stop?.();
    stop = start(
      (data) => setState({ data, loading: false, error: null }),
      (error) => setState({ ...state, loading: false, error }),
    );
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    if (!stop) connect();
    return () => listeners.delete(listener);
  };

  const getSnapshot = () => state;

  return {
    subscribe,
    getSnapshot,
    /** Reconnect, e.g. after signing in, when the server may now allow the read. */
    restart() {
      if (!stop) return; // nobody is listening yet: it'll connect when they do
      setState({ data: empty, loading: true, error: null });
      connect();
    },
  };
}

type LiveStore<T> = ReturnType<typeof createLiveStore<T>>;

/**
 * Reads a live store in a component and re-renders when it changes.
 * (A standalone `useX` function so the React Compiler knows it's a hook and never caches it.)
 */
export function useLiveStore<T>(store: LiveStore<T>): LiveState<T> {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}
