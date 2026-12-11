/**
 * Data layer for the admin dashboard. Screens get admin data ONLY through these hooks.
 *
 * The data is a snapshot, not live: it is fetched when the screen opens and again when the
 * admin pulls Refresh, so the dashboard doesn't keep a listener on every collection.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { backend } from '../backend';
import { AdminSummary, summariseAdmin } from '../lib/admin';
import type { DataResult } from './carbon';

/**
 * Whether the signed-in user is an admin, for showing the menu link and guarding the screen.
 * @param userId - the signed-in user's id ('' when signed out); checked again when it changes
 * @returns isAdmin (false until known) and whether the check has finished
 */
export function useIsAdmin(userId: string): { isAdmin: boolean; checked: boolean } {
  const [state, setState] = useState({ isAdmin: false, checked: false, userId: '' });

  useEffect(() => {
    let current = true;
    if (!userId) return;
    backend.admin
      .isAdmin()
      .catch(() => false) // offline or no answer: just don't show admin things
      .then((isAdmin) => {
        if (current) setState({ isAdmin, checked: true, userId });
      });
    return () => {
      current = false;
    };
  }, [userId]);

  // An answer for a previous user (or none yet) doesn't count.
  if (!userId) return { isAdmin: false, checked: true };
  if (state.userId !== userId) return { isAdmin: false, checked: false };
  return { isAdmin: state.isAdmin, checked: state.checked };
}

export interface AdminSummaryResult extends DataResult<AdminSummary | null> {
  /** When the snapshot was taken (ISO), or null before the first one arrives. */
  generatedAt: string | null;
  /** Fetches a new snapshot. */
  refresh: () => void;
}

/**
 * Everything the admin dashboard shows: users, credits issued, swaps and listings, with totals.
 * @param enabled - only fetch once we know the user is an admin
 */
export function useAdminSummary(enabled: boolean): AdminSummaryResult {
  const [overview, setOverview] = useState<Awaited<
    ReturnType<typeof backend.admin.overview>
  > | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let current = true;
    backend.admin
      .overview()
      .then((data) => {
        if (!current) return;
        setOverview(data);
        setError(null);
      })
      .catch((e: Error) => current && setError(e))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [enabled, attempt]);

  const data = useMemo(() => (overview ? summariseAdmin(overview) : null), [overview]);
  const refresh = useCallback(() => {
    setLoading(true);
    setAttempt((n) => n + 1);
  }, []);
  return { data, loading, error, generatedAt: overview?.generatedAt ?? null, refresh };
}
