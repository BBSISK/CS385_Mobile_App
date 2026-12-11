// src/backend/types.ts
/**
 * The contract every backend (mock and Firebase) must follow.
 *
 * Screens never import a backend directly. They use the hooks in src/api, which talk only to
 * these interfaces, so the tests and offline demos can run on the mock with no screen changes.
 *
 * Rules every implementation must keep:
 * - Reads are subscriptions: call the callback straight away with the current data, then again
 *   whenever it changes (Firestore onSnapshot on Firebase).
 * - Return plain app objects (`Item`, `CompletedExchange`, `AppUser`), never SDK types.
 * - Throw `BackendError` with a message a student can read when something fails.
 */
import type { CompletedExchange } from '../lib/ledger';
import type { Swap } from '../lib/swaps';

export type { Swap, SwapStatus } from '../lib/swaps';

/** Call to stop listening. */
export type Unsubscribe = () => void;

/** A marketplace item, as the screens use it. */
export interface Item {
  id: string;
  title: string;
  condition: string;
  size: string;
  /** Who it's for: Women, Men, Sportswear or Designer. */
  category: string;
  /** Type of item, e.g. "Outerwear". Drives the carbon estimate. */
  subcategory: string;
  status: string;
  /** When it was listed, ready to show, e.g. "Just now" or "2 Dec". */
  uploaded: string;
  description: string;
  pickup: string;
  /** Main photo shown on cards and Item detail. */
  image?: string;
  /** All photos, for listings made in the app. */
  photos?: string[];
  imageCredit?: { photographer: string; source: string };
  /** The user who listed it. Missing on the old mock items. */
  ownerId?: string;
  /** Their @username, shown on the listing and in swaps. */
  ownerName?: string;
}

/** What a new listing needs. The backend adds the id, owner and upload time. */
export type NewItem = Omit<Item, 'id' | 'uploaded' | 'ownerId'>;

/** The fields an owner can change when editing a listing (not its owner, status or id). */
export const EDITABLE_ITEM_FIELDS = [
  'title',
  'description',
  'category',
  'subcategory',
  'condition',
  'size',
  'pickup',
  'photos',
  'image',
] as const;

export type ItemChanges = Pick<Item, (typeof EDITABLE_ITEM_FIELDS)[number]>;

/** The signed-in student. */
export interface AppUser {
  id: string;
  email: string;
  /** Shown as @username. Taken from the email until profiles exist. */
  username: string;
}

export interface AuthService {
  /** The signed-in user right now, or null. */
  currentUser(): AppUser | null;
  /** Called straight away, then whenever someone signs in or out. */
  onAuthChange(callback: (user: AppUser | null) => void): Unsubscribe;
  signIn(email: string, password: string): Promise<AppUser>;
  signUp(email: string, password: string): Promise<AppUser>;
  signOut(): Promise<void>;
  /**
   * Emails a link the student opens to choose a new password. Resolves the same way whether or
   * not an account exists for that email, so nobody can use it to find out who has an account.
   * @throws BackendError if the email is missing or invalid, or the email can't be sent
   */
  resetPassword(email: string): Promise<void>;
}

export interface ItemsRepository {
  /** All items, newest first. */
  subscribe(onItems: (items: Item[]) => void, onError: (error: Error) => void): Unsubscribe;
  /** Saves a new listing owned by `ownerId` and returns it with its new id. */
  create(item: NewItem, ownerId: string): Promise<Item>;
  /**
   * Saves the owner's edits to an active listing. `image` undefined means "no photo".
   * The server must refuse it for anyone but the owner (see firestore.rules).
   */
  update(itemId: string, changes: ItemChanges): Promise<void>;
}

export interface PhotoStorage {
  /**
   * Uploads a photo from the phone and returns a URL anyone signed in can load.
   * Implementations without file storage may return `localUri` unchanged.
   */
  upload(localUri: string, ownerId: string): Promise<string>;
}

export interface ExchangesRepository {
  /** Every completed exchange. The points ledger is worked out from these in src/lib/ledger. */
  subscribe(
    onExchanges: (exchanges: CompletedExchange[]) => void,
    onError: (error: Error) => void,
  ): Unsubscribe;
}

export interface SwapsRepository {
  /** Swaps the user is giving or receiving in, newest first. */
  subscribe(
    userId: string,
    onSwaps: (swaps: Swap[]) => void,
    onError: (error: Error) => void,
  ): Unsubscribe;
  /** Saves a new request (status "requested") and returns it with its id. */
  create(swap: Omit<Swap, 'id'>): Promise<Swap>;
  /** Saves a reply or cancellation worked out by src/lib/swaps (only `status` changes). */
  updateStatus(swap: Swap): Promise<void>;
  /**
   * Confirms the hand-over for `userId`, safely even if both people tap at the same moment.
   * If this completes the swap, it must also, in the same step, record the exchange
   * (id = swap id) and mark the item "Completed". Returns the updated swap.
   */
  confirm(swapId: string, userId: string): Promise<Swap>;
}

/**
 * The clothing emission factor as reported by the Climatiq API, via our Cloud Function
 * (functions/src/clothingFactor.ts sends the same shape).
 */
export interface LiveCarbonFactor {
  /** kg CO₂e per kg of clothing. */
  kgCo2ePerKg: number;
  /** "Climatiq" when the number came from the API, "built-in" when it is the app's own. */
  provider: 'Climatiq' | 'built-in';
  /** Climatiq's factor ID, or null for the built-in value. */
  factorId: string | null;
  /** Original publisher of the factor, e.g. "BEIS", if known. */
  source: string | null;
  /** Year of the factor, if known. */
  year: number | null;
  /** When Climatiq was asked (ISO time), or null for the built-in value. */
  fetchedAt: string | null;
  /** True when the function reused its cached answer instead of asking Climatiq again. */
  cached: boolean;
  /** Set when Climatiq failed and this is a fallback: why, e.g. "unauthorized (HTTP 401)". */
  fallbackReason?: string | null;
}

export interface CarbonFactorService {
  /** Asks for the current clothing factor. Rejects with a BackendError if it can't. */
  clothing(): Promise<LiveCarbonFactor>;
}

// ---------- Admin dashboard ----------
// What the `adminOverview` Cloud Function sends. A copy of the types in
// functions/src/adminOverview.ts (the app may not import server code);
// functions/src/__tests__/adminOverview.test.ts fails to type-check if the two drift apart.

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

/**
 * The admin dashboard. Admins are marked with an `admin` custom claim on their Firebase Auth
 * account, set by scripts/admin/set-admin.mjs. Only the server can set it.
 */
export interface AdminService {
  /** True if the signed-in user is an admin. False when signed out. */
  isAdmin(): Promise<boolean>;
  /**
   * Every account, listing, swap and completed exchange. Read-only.
   * @throws BackendError if the caller isn't an admin or the server can't be reached
   */
  overview(): Promise<AdminOverview>;
}

export interface Backend {
  name: 'mock' | 'firebase';
  auth: AuthService;
  items: ItemsRepository;
  photos: PhotoStorage;
  exchanges: ExchangesRepository;
  swaps: SwapsRepository;
  carbonFactors: CarbonFactorService;
  admin: AdminService;
}

/** An error with a message that's fine to show on screen. */
export class BackendError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackendError';
  }
}

/** Shared by every backend so dates look the same whichever one is running. */
export function formatUploaded(date: Date | undefined, now = new Date()): string {
  if (!date) return 'Just now';
  const minutes = (now.getTime() - date.getTime()) / 60000;
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${Math.floor(minutes)} min ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} h ago`;
  return date.toLocaleDateString('en-IE', { day: 'numeric', month: 'short' });
}

/** "jane.doe.2026@mumail.ie" → "jane.doe.2026" */
export function usernameFromEmail(email: string): string {
  return email.split('@')[0] || email;
}
