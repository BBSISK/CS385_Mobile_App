// src/api/swaps.ts
/**
 * Swaps for screens: request an item, accept or decline, cancel, confirm the hand-over.
 * The rules for each step live in src/lib/swaps.ts; the backend only saves the result.
 */
import { backend, BackendError, type Item } from '../backend';
import { cancel, checkCanRequest, isOpen, respond, Swap, SwapError } from '../lib/swaps';
import { useAuth } from './auth';
import { createLiveStore, useLiveStore } from './liveStore';

export type { Swap } from '../lib/swaps';

const swapsStore = createLiveStore<Swap[]>([], (onData, onError) => {
  const user = backend.auth.currentUser();
  if (!user) {
    onData([]);
    return () => {};
  }
  return backend.swaps.subscribe(user.id, onData, onError);
});

// Each student sees their own swaps, so listen again when someone signs in or out.
backend.auth.onAuthChange(() => swapsStore.restart());

/** The signed-in student's swaps (giving and receiving), newest first. */
export function useMySwaps(): Swap[] {
  return useLiveStore(swapsStore).data;
}

/** The open swap the signed-in student has asked for on this item, if any. */
export function useMyRequestFor(itemId: string | undefined): Swap | undefined {
  const { user } = useAuth();
  const swaps = useMySwaps();
  return swaps.find((s) => s.itemId === itemId && s.receiverId === user?.id && isOpen(s));
}

/** Turns rule errors into on-screen messages. */
async function run<T>(step: () => Promise<T>): Promise<T> {
  try {
    return await step();
  } catch (error) {
    if (error instanceof SwapError) throw new BackendError(error.message);
    throw error;
  }
}

function me() {
  const user = backend.auth.currentUser();
  if (!user) throw new BackendError('Sign in first.');
  return user;
}

/**
 * Asks the owner for an item.
 * @param existing - the student's current swaps, to stop duplicate requests
 */
export function requestSwap(item: Item, existing: Swap[]): Promise<Swap> {
  return run(async () => {
    const user = me();
    checkCanRequest(item, user.id, existing);
    return backend.swaps.create({
      itemId: item.id,
      itemTitle: item.title,
      ...(item.image ? { itemImage: item.image } : {}),
      subcategory: item.subcategory,
      giverId: item.ownerId!,
      giverName: item.ownerName ?? 'the owner',
      receiverId: user.id,
      receiverName: user.username,
      pickup: item.pickup,
      status: 'requested',
      giverConfirmed: false,
      receiverConfirmed: false,
      createdAt: new Date().toISOString(),
    });
  });
}

/** The owner accepts (true) or declines (false) a request. */
export function respondToSwap(swap: Swap, accept: boolean): Promise<void> {
  return run(() => backend.swaps.updateStatus(respond(swap, me().id, accept)));
}

/** Either person calls the swap off. */
export function cancelSwap(swap: Swap): Promise<void> {
  return run(() => backend.swaps.updateStatus(cancel(swap, me().id)));
}

/** Confirms the item changed hands. The second confirmation completes the swap and awards points. */
export function confirmHandOver(swap: Swap): Promise<Swap> {
  return run(() => backend.swaps.confirm(swap.id, me().id));
}
