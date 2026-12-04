import { beforeEach, describe, expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { addItem, checkPhotosAreShared, resetItems, useItems } from '../items';
import { items as mockItems } from '../../constants/mockData';
import type { ListingDraft } from '../../lib/listing';
import { DEMO_USER, mockBackend } from '../../backend/mock';

const draft: ListingDraft = {
  title: '  Grey hoodie  ',
  description: '',
  category: 'Men',
  subcategory: 'Tops',
  condition: 'Good',
  size: 'M',
  pickup: 'Library',
  photos: ['file:///one.jpg', 'file:///two.jpg'],
};

describe('items data layer', () => {
  beforeEach(() => resetItems());

  it('starts with the mock items', async () => {
    const { result } = await renderHook(() => useItems());
    expect(result.current).toHaveLength(mockItems.length);
  });

  it('adds a new listing to the front, as Active, with the next id', async () => {
    const { result } = await renderHook(() => useItems());
    let created: Awaited<ReturnType<typeof addItem>> | undefined;
    await act(async () => {
      created = await addItem(draft);
    });

    expect(created).toMatchObject({ id: '7', title: 'Grey hoodie', status: 'Active' });
    expect(result.current[0].id).toBe('7');
    expect(result.current).toHaveLength(mockItems.length + 1);
  });

  it('uses the first photo as the main image', async () => {
    expect((await addItem(draft)).image).toBe('file:///one.jpg');
  });

  it('has no main image when no photos were added', async () => {
    expect((await addItem({ ...draft, photos: [] })).image).toBeUndefined();
  });

  it('records who listed the item', async () => {
    expect((await addItem(draft)).ownerId).toBe(DEMO_USER.id);
  });

  it('refuses to list an item when signed out', async () => {
    await mockBackend.auth.signOut();
    await expect(addItem(draft)).rejects.toThrow('Sign in to list an item.');
  });
});

describe('photo safeguard', () => {
  const online = 'https://firebasestorage.googleapis.com/v0/b/mintedmu/o/items%2Fa.jpg';

  it('accepts uploaded photos on a shared backend', () => {
    expect(() => checkPhotosAreShared([online], 'firebase')).not.toThrow();
    expect(() => checkPhotosAreShared([], 'firebase')).not.toThrow();
  });

  it('refuses photos that only exist on one device', () => {
    for (const local of [
      'file:///data/user/0/cache/a.jpg',
      'blob:https://mintedmu.onrender.com/x',
    ]) {
      expect(() => checkPhotosAreShared([online, local], 'firebase')).toThrow(
        'other students wouldn’t see it',
      );
      expect(() => checkPhotosAreShared([local], 'supabase')).toThrow();
    }
  });

  it('lets the demo backend keep local photos', () => {
    expect(() => checkPhotosAreShared(['file:///one.jpg'], 'mock')).not.toThrow();
  });
});
