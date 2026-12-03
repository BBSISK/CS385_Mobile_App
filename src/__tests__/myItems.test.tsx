import { describe, expect, it } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { addItem } from '../api/items';

const APP_DIR = './src/app';

describe('My items', () => {
  it('shows only the signed-in student’s own active listings', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/wardrobe' });

    expect(screen.getByText('Running shorts')).toBeTruthy(); // listed by username123
    expect(screen.queryByText('Denim jacket')).toBeNull(); // someone else's
  });

  it('includes an item as soon as you list it', async () => {
    await act(async () => {
      await addItem({
        title: 'Grey hoodie',
        description: '',
        category: 'Men',
        subcategory: 'Tops',
        condition: 'Good',
        size: 'M',
        pickup: 'Library',
        photos: [],
      });
    });
    await renderRouter(APP_DIR, { initialUrl: '/wardrobe' });

    expect(screen.getByText('Grey hoodie')).toBeTruthy();
  });
});

describe('Item detail', () => {
  it('shows "Your listing" and Edit instead of Request on your own item', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/item/5' });

    expect(screen.getByText('Your listing')).toBeTruthy();
    expect(screen.queryByText('Request')).toBeNull();

    await fireEvent.press(screen.getByText('Edit listing'));
    expect(screen).toHavePathname('/edit/5');
  });

  it('links a swapped item of yours back to Wardrobe instead of Edit', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/item/4' }); // Silk scarf: already swapped

    expect(screen.queryByText('Edit listing')).toBeNull();
    await fireEvent.press(screen.getByText('See your items'));
    expect(screen).toHavePathname('/wardrobe');
  });

  it('lets you request someone else’s item', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/item/1' });

    expect(screen.getByText('Request')).toBeTruthy();
    expect(screen.queryByText('Your listing')).toBeNull();
  });
});
