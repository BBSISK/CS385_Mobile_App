/**
 * The admin dashboard's data, for the `adminOverview` callable function (see ./index.ts).
 *
 * Kept free of Firebase calls so it can be unit-tested: index.ts reads the raw documents with
 * the Admin SDK and passes them here. Nothing in this file writes anything.
 *
 * Points are NOT worked out here. The app works them out from `exchanges` with the same
 * tested ledger rules it uses on Profile (src/lib/ledger.ts), so the numbers always match.
 * The types below are copied in the app (src/backend/types.ts), which may not import server
 * code; the test file type-checks that the two copies still match.
 */

/** A Firebase Auth account, as the dashboard shows it. */
export interface AdminUserRow {
  id: string;
  email: string;
  /** Part of the email before the @, as the app shows it. */
  username: string;
  /** ISO time the account was made, or null if unknown. */
  createdAt: string | null;
  /** ISO time of the last sign-in, or null if never. */
  lastSignInAt: string | null;
  disabled: boolean;
  admin: boolean;
}

export interface AdminItemRow {
  id: string;
  title: string;
  subcategory: string;
  status: string;
  ownerId: string;
  ownerName: string;
  /** ISO time it was listed, or null for old documents without one. */
  createdAt: string | null;
  /** True for the seed script's demo data. */
  seed: boolean;
}

export interface AdminSwapRow {
  id: string;
  itemId: string;
  itemTitle: string;
  subcategory: string;
  giverId: string;
  giverName: string;
  receiverId: string;
  receiverName: string;
  status: string;
  createdAt: string | null;
  completedAt: string | null;
}

export interface AdminExchangeRow {
  id: string;
  itemId: string;
  giverId: string;
  receiverId: string;
  subcategory: string;
  completedAt: string;
}

export interface AdminOverview {
  /** ISO time this snapshot was made. */
  generatedAt: string;
  users: AdminUserRow[];
  items: AdminItemRow[];
  swaps: AdminSwapRow[];
  exchanges: AdminExchangeRow[];
}

/** The parts of a firebase-admin UserRecord we use. */
export interface AuthUserLike {
  uid: string;
  email?: string;
  disabled: boolean;
  customClaims?: Record<string, unknown>;
  metadata: { creationTime?: string; lastSignInTime?: string | null };
}

/** A Firestore document: its id and data, as `doc.data()` returns it. */
export interface RawDoc {
  id: string;
  data: Record<string, unknown>;
}

/**
 * True if the caller's ID token carries the admin custom claim. The claim is set only by
 * scripts/admin/set-admin.mjs (Admin SDK), never by the app, so a student can't make
 * themselves an admin.
 */
export function isAdminToken(token: Record<string, unknown> | undefined): boolean {
  return token?.admin === true;
}

const text = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback;

/** Firestore Timestamp, Date, ISO string or epoch millis → ISO string; anything else → null. */
export function toIso(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === 'string') return Number.isNaN(Date.parse(value)) ? null : value;
  if (typeof value === 'number') return new Date(value).toISOString();
  if (value instanceof Date) return value.toISOString();
  const maybe = value as { toDate?: () => Date };
  if (typeof maybe.toDate === 'function') return maybe.toDate().toISOString();
  return null;
}

/** Auth's dates are like "Thu, 10 Dec 2026 14:49:00 GMT". */
const authDate = (value: string | null | undefined) =>
  value ? new Date(value).toISOString() : null;

/** Newest first; rows without a date go last. */
const newestFirst =
  <T>(date: (row: T) => string | null) =>
  (a: T, b: T) =>
    (date(b) ?? '').localeCompare(date(a) ?? '');

/**
 * Turns raw Auth accounts and Firestore documents into the plain rows the dashboard shows.
 * @returns every user, listing, swap and completed exchange, newest first
 */
export function buildAdminOverview(input: {
  users: AuthUserLike[];
  items: RawDoc[];
  swaps: RawDoc[];
  exchanges: RawDoc[];
  now: Date;
}): AdminOverview {
  const users: AdminUserRow[] = input.users.map((u) => {
    const email = u.email ?? '';
    return {
      id: u.uid,
      email,
      username: email.split('@')[0] || email || u.uid,
      createdAt: authDate(u.metadata.creationTime),
      lastSignInAt: authDate(u.metadata.lastSignInTime),
      disabled: u.disabled,
      admin: isAdminToken(u.customClaims),
    };
  });

  const items: AdminItemRow[] = input.items.map(({ id, data }) => ({
    id,
    title: text(data.title, '(untitled)'),
    subcategory: text(data.subcategory),
    status: text(data.status, 'Active'),
    ownerId: text(data.ownerId),
    ownerName: text(data.ownerName),
    createdAt: toIso(data.createdAt),
    seed: data.seed === true,
  }));

  const swaps: AdminSwapRow[] = input.swaps.map(({ id, data }) => ({
    id,
    itemId: text(data.itemId),
    itemTitle: text(data.itemTitle),
    subcategory: text(data.subcategory),
    giverId: text(data.giverId),
    giverName: text(data.giverName),
    receiverId: text(data.receiverId),
    receiverName: text(data.receiverName),
    status: text(data.status),
    createdAt: toIso(data.createdAt),
    completedAt: toIso(data.completedAt),
  }));

  const exchanges: AdminExchangeRow[] = input.exchanges
    .map(({ id, data }) => ({
      id,
      itemId: text(data.itemId),
      giverId: text(data.giverId),
      receiverId: text(data.receiverId),
      subcategory: text(data.subcategory),
      completedAt: toIso(data.completedAt) ?? '',
    }))
    .filter((e) => e.giverId && e.receiverId);

  return {
    generatedAt: input.now.toISOString(),
    users: users.sort(newestFirst((u) => u.createdAt)),
    items: items.sort(newestFirst((i) => i.createdAt)),
    swaps: swaps.sort(newestFirst((s) => s.createdAt)),
    exchanges: exchanges.sort(newestFirst((e) => e.completedAt)),
  };
}
