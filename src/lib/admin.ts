/**
 * Totals for the admin dashboard, worked out from the raw rows the `adminOverview` Cloud
 * Function sends (or the mock backend makes).
 *
 * Credits use the same ledger rules as Profile (./ledger.ts): both people in a swap earn the
 * full points, and campus kg CO₂e is counted once per exchange. So an admin sees exactly the
 * numbers the students see.
 */
import type { AdminItemRow, AdminOverview, AdminSwapRow, AdminUserRow } from '../backend/types';
import { buildLedger, LedgerEntry, summariseCampus, summariseForUser } from './ledger';

/** One user, with what they've done in the app. */
export interface AdminUserSummary extends AdminUserRow {
  points: number;
  kgCo2e: number;
  itemsGiven: number;
  itemsReceived: number;
  /** Listings they've made, any status. */
  listings: number;
}

/** One credit given out: a ledger row with names, for the Credits list. */
export interface AdminCreditRow extends LedgerEntry {
  username: string;
  subcategory: string;
}

export interface AdminSummary {
  totals: {
    users: number;
    admins: number;
    /** Signed in during the 7 days before the snapshot. */
    activeLast7Days: number;
    listings: number;
    activeListings: number;
    swaps: number;
    /** Completed exchanges: the swaps that earned points (the seed's demo ones included). */
    completedSwaps: number;
    /** Requested or accepted: still waiting for someone. */
    openSwaps: number;
    pointsAwarded: number;
    kgCo2e: number;
  };
  /** How many swaps are in each status, e.g. { requested: 2, completed: 5 }. */
  swapsByStatus: Record<string, number>;
  /** How many listings are in each status, e.g. { Active: 9, Completed: 3 }. */
  listingsByStatus: Record<string, number>;
  /** Users, most points first. */
  users: AdminUserSummary[];
  /** Every credit given out, newest first. */
  credits: AdminCreditRow[];
  /** Every swap, newest first (as sent). */
  swapRows: AdminSwapRow[];
  /** Every listing, newest first (as sent). */
  itemRows: AdminItemRow[];
}

const DAY = 24 * 60 * 60 * 1000;

function countBy<T>(rows: T[], key: (row: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) counts[key(row)] = (counts[key(row)] ?? 0) + 1;
  return counts;
}

/**
 * Works out the dashboard from a snapshot.
 * @param overview - what the adminOverview function returned
 * @returns totals, per-user rows and the credit list
 */
export function summariseAdmin(overview: AdminOverview): AdminSummary {
  const ledger = buildLedger(overview.exchanges);
  const campus = summariseCampus(ledger);
  const listingsByOwner = countBy(overview.items, (i) => i.ownerId);
  const names = new Map(overview.users.map((u) => [u.id, u.username]));
  const subcategoryOf = new Map(overview.exchanges.map((e) => [e.id, e.subcategory]));
  const since = Date.parse(overview.generatedAt) - 7 * DAY;

  const users: AdminUserSummary[] = overview.users
    .map((u) => ({
      ...u,
      ...summariseForUser(ledger, u.id),
      listings: listingsByOwner[u.id] ?? 0,
    }))
    .sort((a, b) => b.points - a.points || a.username.localeCompare(b.username));

  const credits: AdminCreditRow[] = ledger
    .map((entry) => ({
      ...entry,
      username: names.get(entry.userId) ?? entry.userId,
      subcategory: subcategoryOf.get(entry.exchangeId) ?? '',
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const swapsByStatus = countBy(overview.swaps, (s) => s.status);
  const listingsByStatus = countBy(overview.items, (i) => i.status);

  return {
    totals: {
      users: overview.users.length,
      admins: overview.users.filter((u) => u.admin).length,
      activeLast7Days: overview.users.filter(
        (u) => u.lastSignInAt && Date.parse(u.lastSignInAt) >= since,
      ).length,
      listings: overview.items.length,
      activeListings: listingsByStatus.Active ?? 0,
      swaps: overview.swaps.length,
      completedSwaps: campus.exchanges,
      openSwaps: (swapsByStatus.requested ?? 0) + (swapsByStatus.accepted ?? 0),
      pointsAwarded: campus.pointsAwarded,
      kgCo2e: campus.kgCo2e,
    },
    swapsByStatus,
    listingsByStatus,
    users,
    credits,
    swapRows: overview.swaps,
    itemRows: overview.items,
  };
}
