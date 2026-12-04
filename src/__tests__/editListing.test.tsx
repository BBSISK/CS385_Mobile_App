import { describe, expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

const APP_DIR = './src/app';
const WAIT = { timeout: 4000 };

// In the demo data, username123 (signed in) owns item 5 (Running shorts, Active) and
// item 4 (Silk scarf, already swapped); item 1 (Denim jacket) belongs to someone else.
describe('editing a listing', () => {
  it('opens from the pencil in Wardrobe, saves, and shows the change', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/wardrobe' });

    await fireEvent.press(screen.getByLabelText('Edit Running shorts'));
    expect(screen).toHavePathname('/edit/5');
    expect(screen.getByDisplayValue('Running shorts')).toBeTruthy(); // form starts filled in

    await fireEvent.changeText(screen.getByTestId('title-input'), 'Navy running shorts');
    await fireEvent.press(screen.getByText('Save changes'));

    expect(await screen.findByText('Navy running shorts', {}, WAIT)).toBeTruthy();
    expect(screen).toHavePathname('/item/5');
  });

  it('offers Edit listing on your own item, and not on someone else’s', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/item/5' });
    expect(screen.getByText('Edit listing')).toBeTruthy();

    await renderRouter(APP_DIR, { initialUrl: '/item/1' });
    expect(screen.queryByText('Edit listing')).toBeNull();
  });

  it('won’t save a listing with a missing title', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/edit/5' });

    await fireEvent.changeText(screen.getByTestId('title-input'), '');
    await fireEvent.press(screen.getByText('Save changes'));

    expect(screen.getByText('Add a title of at least 3 characters')).toBeTruthy();
    expect(screen).toHavePathname('/edit/5');
  });

  it('refuses to edit someone else’s listing', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/edit/1' });

    expect(screen.getByText('You can only edit your own listings.')).toBeTruthy();
    expect(screen.queryByText('Save changes')).toBeNull();
  });

  it('refuses to edit an item that has already been swapped', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/edit/4' });

    expect(
      screen.getByText('This item has already been swapped, so it can’t be edited.'),
    ).toBeTruthy();
  });
});
