import { describe, expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

// Keep screen tests on the in-memory backend even when the developer's root .env.local
// selects Firebase. The app route is loaded when renderRouter starts.
process.env.EXPO_PUBLIC_BACKEND = 'mock';

const APP_DIR = './src/app';

describe('Home screen', () => {
  it('displays the active demo listings', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });

    expect(screen.getByText('Denim jacket')).toBeTruthy();
    expect(screen.getByText('Rugby jersey')).toBeTruthy();
    expect(screen.getByText('Running shorts')).toBeTruthy();
    expect(screen.getByText('Linen shirt')).toBeTruthy();
    expect(screen.getByText('Wool coat')).toBeTruthy();
  });

  it('filters listings by the search query', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });

    await fireEvent.changeText(screen.getByPlaceholderText('Search for an item'), 'linen');

    expect(screen.getByText('Linen shirt')).toBeTruthy();
    expect(screen.queryByText('Denim jacket')).toBeNull();
    expect(screen.queryByText('Rugby jersey')).toBeNull();
  });

  it('shows no listing cards when the search has no matches', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });

    await fireEvent.changeText(screen.getByPlaceholderText('Search for an item'), 'not found');

    expect(screen.queryByText('Denim jacket')).toBeNull();
    expect(screen.queryByText('Linen shirt')).toBeNull();
    expect(screen.queryByText('Rugby jersey')).toBeNull();
  });
});
