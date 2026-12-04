// src/lib/swaps.ts
/**
 * The swap flow, as pure functions shared by every backend (and mirrored by firestore.rules).
 *
 *   requested ──giver accepts──▶ accepted ──both confirm hand-over──▶ completed
 *       │                            │
 *       ├─giver declines─▶ declined  └─either cancels─▶ cancelled
 *       └─receiver cancels─▶ cancelled
 *
 * Points are only earned when a swap reaches `completed`, which needs BOTH people to confirm
 * they met and the item changed hands. Then one exchange is recorded (see ./ledger.ts).
 */
import type { CompletedExchange } from './ledger';

export type SwapStatus = 'requested' | 'accepted' | 'declined' | 'cancelled' | 'completed';

export interface Swap {
  id: string;
  itemId: string;
  itemTitle: string;
  itemImage?: string;
  /** Type of item, e.g. "Outerwear": decides the points. */
  subcategory: string;
  /** Owner of the item: gives it away. */
  giverId: string;
  giverName: string;
  /** The student who asked for it. */
  receiverId: string;
  receiverName: string;
  /** Where to meet, copied from the listing. */
  pickup: string;
  status: SwapStatus;
  giverConfirmed: boolean;
  receiverConfirmed: boolean;
  /** ISO date-time the request was made. */
  createdAt: string;
  /** ISO date-time both confirmed. */
  completedAt?: string;
}

/** Thrown when someone tries a step that isn't allowed. The message can be shown on screen. */
export class SwapError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SwapError';
  }
}

export type Role = 'giver' | 'receiver';

/** The user's part in a swap, or null if they're not in it. */
export function roleIn(swap: Swap, userId: string): Role | null {
  if (swap.giverId === userId) return 'giver';
  if (swap.receiverId === userId) return 'receiver';
  return null;
}

/** Still in progress (not declined, cancelled or completed). */
export function isOpen(swap: Swap): boolean {
  return swap.status === 'requested' || swap.status === 'accepted';
}

/** Name of the other person, from this user's point of view. */
export function otherPerson(swap: Swap, userId: string): string {
  return roleIn(swap, userId) === 'giver' ? swap.receiverName : swap.giverName;
}

/**
 * Checks a new request before it's saved.
 * @throws SwapError if the item is yours, already swapped, or you already asked for it
 */
export function checkCanRequest(
  item: { id: string; ownerId?: string; status: string },
  userId: string,
  existingSwaps: Swap[],
): void {
  if (!item.ownerId) throw new SwapError('This demo item can’t be requested.');
  if (item.ownerId === userId) throw new SwapError('You can’t request your own item.');
  if (item.status === 'Completed') throw new SwapError('This item has already been swapped.');
  if (existingSwaps.some((s) => s.itemId === item.id && s.receiverId === userId && isOpen(s))) {
    throw new SwapError('You’ve already requested this item.');
  }
}

/** The giver accepts or declines a request. */
export function respond(swap: Swap, userId: string, accept: boolean): Swap {
  if (roleIn(swap, userId) !== 'giver') throw new SwapError('Only the owner can reply.');
  if (swap.status !== 'requested') throw new SwapError('This request has already been answered.');
  return { ...swap, status: accept ? 'accepted' : 'declined' };
}

/** Either person calls it off before it's completed. */
export function cancel(swap: Swap, userId: string): Swap {
  if (!roleIn(swap, userId)) throw new SwapError('You’re not part of this swap.');
  if (!isOpen(swap)) throw new SwapError('This swap is already closed.');
  return { ...swap, status: 'cancelled' };
}

/**
 * One person confirms the hand-over. When the second person confirms, the swap completes.
 * @returns the updated swap
 */
export function confirmHandOver(swap: Swap, userId: string, now = new Date()): Swap {
  const role = roleIn(swap, userId);
  if (!role) throw new SwapError('You’re not part of this swap.');
  if (swap.status !== 'accepted') throw new SwapError('The owner needs to accept first.');

  const next: Swap = {
    ...swap,
    giverConfirmed: swap.giverConfirmed || role === 'giver',
    receiverConfirmed: swap.receiverConfirmed || role === 'receiver',
  };
  if (next.giverConfirmed && next.receiverConfirmed) {
    return { ...next, status: 'completed', completedAt: now.toISOString() };
  }
  return next;
}

/** True if this user has confirmed and is waiting for the other person. */
export function waitingForOther(swap: Swap, userId: string): boolean {
  const role = roleIn(swap, userId);
  if (swap.status !== 'accepted' || !role) return false;
  return role === 'giver' ? swap.giverConfirmed : swap.receiverConfirmed;
}

/** The exchange a completed swap records. Its id is the swap's id, so it can only exist once. */
export function exchangeFor(swap: Swap): CompletedExchange {
  if (swap.status !== 'completed' || !swap.completedAt) {
    throw new SwapError('Only a completed swap earns points.');
  }
  return {
    id: swap.id,
    itemId: swap.itemId,
    giverId: swap.giverId,
    receiverId: swap.receiverId,
    subcategory: swap.subcategory,
    completedAt: swap.completedAt,
  };
}
