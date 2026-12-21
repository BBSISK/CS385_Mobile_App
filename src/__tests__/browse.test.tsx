import { describe, expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

// Keep screen tests on the in-memory backend even when the developer's root .env.local
// selects Firebase. The app route is loaded when renderRouter starts.
process.env.EXPO_PUBLIC_BACKEND = 'mock';

const APP_DIR = './src/app';

describe('Browse screen', () => {
  it('displays the four marketplace categories and their item types', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/browse' });

    expect(screen.getByText('Clothes')).toBeTruthy();
    expect(screen.getByText('Accessories')).toBeTruthy();
    expect(screen.getByText('Electrical')).toBeTruthy();
    expect(screen.getByText('Books')).toBeTruthy();
    expect(screen.getByText('Tops')).toBeTruthy();
    expect(screen.getByText('Bags')).toBeTruthy();
    expect(screen.getByText('Laptops')).toBeTruthy();
    expect(screen.getByText('Textbooks')).toBeTruthy();
  });

  it('opens the selected category and shows its matching listings', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/browse' });

    await fireEvent.press(screen.getByLabelText('Browse Tops'));

    expect(screen).toHavePathname('/category/Tops');
    expect(screen.getByText('Linen shirt')).toBeTruthy();
    expect(screen.getByText('Rugby jersey')).toBeTruthy();
    expect(screen.queryByText('Denim jacket')).toBeNull();
  });

  it('filters categories by a search query', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/browse' });

    await fireEvent.changeText(screen.getByPlaceholderText('Search for an item'), 'electrical');

    expect(screen.getByText('Electrical')).toBeTruthy();
    expect(screen.getByText('Laptops')).toBeTruthy();
    expect(screen.queryByText('Clothes')).toBeNull();
    expect(screen.queryByText('Tops')).toBeNull();
  });

  it('shows an empty-results message when no category matches', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/browse' });

    await fireEvent.changeText(screen.getByPlaceholderText('Search for an item'), 'not found');

    expect(screen.getByText(/Nothing matches/)).toBeTruthy();
    expect(screen.queryByText('Clothes')).toBeNull();
    expect(screen.queryByText('Electrical')).toBeNull();
  });
});
