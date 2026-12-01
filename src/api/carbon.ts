// src/api/carbon.ts
/**
 * Data layer for carbon credits. Screens get carbon totals ONLY through these hooks.
 *
 * Every backend just supplies completed exchanges; the ledger rules (who earns what, no double
 * counting) are worked out here by the tested pure functions in src/lib/ledger, so the numbers
 * are identical on mock, Firebase and Supabase.
 */
import { useMemo } from 'react';
import { backend } from '../backend';
import {
  buildLedger,
  CampusCarbonSummary,
  CompletedExchange,
  summariseCampus,
  summariseForUser,
  UserCarbonSummary,
} from '../lib/ledger';
import { createLiveStore, useLiveStore } from './liveStore';

/** What every data hook returns. Screens should handle loading and error. */
export interface DataResult<T> {
  data: T;
  loading: boolean;
  error: Error | null;
}

const exchangesStore = createLiveStore<CompletedExchange[]>([], (onData, onError) =>
  backend.exchanges.subscribe(onData, onError),
);

backend.auth.onAuthChange(() => exchangesStore.restart());

/**
 * Carbon totals for one user, for Profile and the side menu.
 * @param userId - the signed-in user's id
 * @returns the user's points, kg CO₂e and item counts
 */
export function useCarbonSummary(userId: string): DataResult<UserCarbonSummary> {
  const { data: exchanges, loading, error } = useLiveStore(exchangesStore);
  const data = useMemo(() => summariseForUser(buildLedger(exchanges), userId), [exchanges, userId]);
  return { data, loading, error };
}

/**
 * Campus-wide carbon totals, for About and the admin dashboard.
 * @returns number of exchanges, points awarded and kg CO₂e saved (counted once per exchange)
 */
export function useCampusCarbonSummary(): DataResult<CampusCarbonSummary> {
  const { data: exchanges, loading, error } = useLiveStore(exchangesStore);
  const data = useMemo(() => summariseCampus(buildLedger(exchanges)), [exchanges]);
  return { data, loading, error };
}
