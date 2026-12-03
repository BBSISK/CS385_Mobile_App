// src/api/items.ts
/**
 * Data layer for marketplace items. Screens read and add items ONLY through these functions.
 * They work the same on every backend (mock, Firebase, Supabase): see src/backend.
 */
import { backend, BackendError, type Item } from '../backend';
import { mockBackend } from '../backend/mock';
import type { ListingDraft } from '../lib/listing';
import { useAuth } from './auth';
import { createLiveStore, useLiveStore } from './liveStore';

export type { Item } from '../backend';

const itemsStore = createLiveStore<Item[]>([], (onData, onError) =>
  backend.items.subscribe(onData, onError),
);

// Signing in or out changes what the server lets us read, so listen again.
backend.auth.onAuthChange(() => itemsStore.restart());

/** All items, newest first. Screens re-render when an item is added. */
export function useItems(): Item[] {
  return useLiveStore(itemsStore).data;
}

/** Items plus loading and error, for screens that show a spinner or an error message. */
export function useItemsState() {
  return useLiveStore(itemsStore);
}

/** Items the signed-in student listed, newest first. Empty when signed out. */
export function useMyItems(): Item[] {
  const items = useItems();
  const { user } = useAuth();
  return user ? items.filter((item) => item.ownerId === user.id) : [];
}

/** True if the signed-in student listed this item. */
export function useIsMine(item: Item | undefined): boolean {
  const { user } = useAuth();
  return Boolean(item && user && item.ownerId === user.id);
}

/**
 * One item by id.
 * @returns the item, or undefined if there's no item with that id (or it's still loading)
 */
export function useItem(id: string | undefined): Item | undefined {
  return useItems().find((item) => item.id === id);
}

/**
 * Checks every photo address can be opened by other people before a listing is saved.
 * A `file://` or `blob:` address only works on the device that took the photo, so on a shared
 * backend it would show as a broken photo for everyone else. The in-memory demo backend is
 * only ever seen on one device, so it can keep local addresses.
 * @throws BackendError if a photo didn't upload to shared storage
 */
export function checkPhotosAreShared(urls: string[], backendName: string): void {
  if (backendName === 'mock') return;
  if (urls.some((url) => !/^https:\/\//.test(url))) {
    throw new BackendError(
      'A photo didn’t upload, so other students wouldn’t see it. Try again, or remove the photo.',
    );
  }
}

/**
 * Uploads the photos and saves a new listing. Call only with a draft that passed
 * validateListing().
 * @param draft - the List screen's form values
 * @returns the new item, so the screen can open it
 * @throws BackendError with a message to show, e.g. when signed out or offline
 */
export async function addItem(draft: ListingDraft): Promise<Item> {
  const user = backend.auth.currentUser();
  if (!user) throw new BackendError('Sign in to list an item.');

  const photos = await Promise.all(draft.photos.map((uri) => backend.photos.upload(uri, user.id)));
  checkPhotosAreShared(photos, backend.name);

  return backend.items.create(
    {
      title: draft.title.trim(),
      description: draft.description.trim(),
      category: draft.category,
      subcategory: draft.subcategory,
      condition: draft.condition,
      size: draft.size,
      pickup: draft.pickup.trim(),
      status: 'Active',
      photos,
      image: photos[0],
      ownerName: user.username,
    },
    user.id,
  );
}

/**
 * Saves the owner's edits to their listing. Photos already online are kept as they are; only
 * newly added ones are uploaded.
 * @param item - the listing as it is now
 * @param draft - the edited form values (already checked with validateListing)
 * @throws BackendError if it isn't yours, has been swapped, or a photo didn't upload
 */
export async function updateItem(item: Item, draft: ListingDraft): Promise<void> {
  const user = backend.auth.currentUser();
  if (!user) throw new BackendError('Sign in to edit your listing.');
  if (item.ownerId !== user.id) throw new BackendError('You can only edit your own listings.');
  if (item.status !== 'Active') {
    throw new BackendError('This item has already been swapped, so it can’t be edited.');
  }

  const photos = await Promise.all(
    draft.photos.map((uri) =>
      /^https:\/\//.test(uri) || item.photos?.includes(uri) || item.image === uri
        ? uri
        : backend.photos.upload(uri, user.id),
    ),
  );
  checkPhotosAreShared(photos, backend.name);

  await backend.items.update(item.id, {
    title: draft.title.trim(),
    description: draft.description.trim(),
    category: draft.category,
    subcategory: draft.subcategory,
    condition: draft.condition,
    size: draft.size,
    pickup: draft.pickup.trim(),
    photos,
    image: photos[0],
  });
}

/** Puts the mock items back and signs the demo user in again. For tests only. */
export function resetItems() {
  mockBackend.reset();
}
