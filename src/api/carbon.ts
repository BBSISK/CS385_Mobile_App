// src/api/carbon.ts
/**
 * Data layer for carbon credits. Screens get carbon totals ONLY through these hooks.
 *
 * Every backend just supplies completed exchanges; the ledger rules (who earns what, no double
 * counting) are worked out here by the tested pure functions in src/lib/ledger, so the numbers
 * are identical on mock and Firebase.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { backend, type LiveCarbonFactor } from '../backend';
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

/** What {@link useLiveClothingFactor} returns: the factor (null until it arrives) and a retry. */
export interface LiveFactorResult extends DataResult<LiveCarbonFactor | null> {
  /** Asks again, e.g. from a Retry button. */
  refresh: () => void;
}

/**
 * The current clothing emission factor from the Climatiq API, for the "How carbon credits
 * work" screen. On Firebase it calls our `clothingFactor` Cloud Function, which holds the
 * Climatiq key; the demo backend answers with the built-in factor.
 *
 * Points are NOT worked out from this number: they use the fixed factor in src/lib/carbon.ts,
 * so a student's points never change after a swap. This is a live check that our figure
 * still matches the official one.
 * @returns the factor, loading and error state, and a refresh function
 */
export function useLiveClothingFactor(): LiveFactorResult {
  const [data, setData] = useState<LiveCarbonFactor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true; // ignore an answer that arrives after the screen has closed
    backend.carbonFactors
      .clothing()
      .then((factor) => current && setData(factor))
      .catch((e: unknown) => current && setError(e instanceof Error ? e : new Error(String(e))))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [attempt]);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setAttempt((n) => n + 1);
  }, []);
  return { data, loading, error, refresh };
}
