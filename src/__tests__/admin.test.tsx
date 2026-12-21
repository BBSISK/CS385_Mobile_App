import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { mockBackend } from '../backend/mock';
import { summariseAdmin } from '../lib/admin';

// Keep screen tests on the in-memory backend even when the developer's root .env.local
// selects Firebase. The app route is loaded when renderRouter starts.
process.env.EXPO_PUBLIC_BACKEND = 'mock';

const APP_DIR = './src/app';

describe('Admin dashboard screen', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('allows the demo admin to open the dashboard and shows calculated KPI tiles', async () => {
    const expected = summariseAdmin(await mockBackend.admin.overview());

    await renderRouter(APP_DIR, { initialUrl: '/admin' });

    expect(screen.getByText('Admin dashboard')).toBeTruthy();
    expect(screen.getByText('Credits issued (points)')).toBeTruthy();
    expect(screen.getByText(expected.totals.pointsAwarded.toLocaleString())).toBeTruthy();
    expect(screen.getByText(`Users · ${expected.totals.admins} admin`)).toBeTruthy();
    expect(screen.getByText('Signed in, last 7 days')).toBeTruthy();
    expect(screen.getByText('Completed swaps')).toBeTruthy();
    expect(screen.getByText('Saved (once per swap)')).toBeTruthy();
    expect(screen.getByText('Open swap requests')).toBeTruthy();
    expect(screen.getByText(`Active listings of ${expected.totals.listings}`)).toBeTruthy();

    for (const value of [
      expected.totals.users,
      expected.totals.activeLast7Days,
      expected.totals.completedSwaps,
      expected.totals.kgCo2e,
      expected.totals.openSwaps,
      expected.totals.activeListings,
    ]) {
      expect(screen.getAllByText(String(value)).length).toBeGreaterThan(0);
    }
  });

  it('denies a non-admin account without bypassing the screen guard', async () => {
    await mockBackend.auth.signIn('randomuser99@mumail.ie', 'secret123');
    await renderRouter(APP_DIR, { initialUrl: '/admin' });

    expect(screen.getByText('Admins only')).toBeTruthy();
    expect(screen.getByText(/isn.t a MintedMU admin/)).toBeTruthy();
    expect(screen.queryByText('Credits issued (points)')).toBeNull();
  });

  it('shows a loading indicator while the admin permission check is pending', async () => {
    jest.spyOn(mockBackend.admin, 'isAdmin').mockReturnValue(new Promise<boolean>(() => {}));
    await renderRouter(APP_DIR, { initialUrl: '/admin' });

    expect(screen.getByLabelText('Loading')).toBeTruthy();
  });

  it('shows user information, filters users, and restores them when search is cleared', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/admin?section=Users' });

    expect(screen.getByText(/@username123/)).toBeTruthy();
    expect(screen.getByText(/@randomuser99/)).toBeTruthy();
    expect(screen.getByPlaceholderText('Search users')).toBeTruthy();

    await fireEvent.changeText(screen.getByPlaceholderText('Search users'), 'randomuser99');
    expect(screen.getByText(/@randomuser99/)).toBeTruthy();
    expect(screen.queryByText(/@username123/)).toBeNull();

    await fireEvent.changeText(screen.getByPlaceholderText('Search users'), '');
    expect(screen.getByText(/@username123/)).toBeTruthy();
    expect(screen.getByText(/@randomuser99/)).toBeTruthy();
  });

  it('shows issued credits in the Credits tab', async () => {
    const expected = summariseAdmin(await mockBackend.admin.overview());
    await renderRouter(APP_DIR, { initialUrl: '/admin?section=Credits' });

    expect(screen.getByPlaceholderText('Search credits')).toBeTruthy();
    const firstCredit = expected.credits[0];
    expect(firstCredit).toBeDefined();
    expect(screen.getByText(`+${firstCredit.points} to @${firstCredit.username}`)).toBeTruthy();
  });

  it('shows swap rows and their statuses', async () => {
    const expected = summariseAdmin(await mockBackend.admin.overview());
    await renderRouter(APP_DIR, { initialUrl: '/admin?section=Swaps' });

    for (const swap of expected.swapRows) {
      expect(screen.getByText(swap.itemTitle || swap.itemId)).toBeTruthy();
      expect(screen.getByText(swap.status)).toBeTruthy();
    }
  });

  it('shows listings and their statuses', async () => {
    const expected = summariseAdmin(await mockBackend.admin.overview());
    await renderRouter(APP_DIR, { initialUrl: '/admin?section=Listings' });

    for (const listing of expected.itemRows) {
      expect(screen.getByText(listing.title)).toBeTruthy();
      expect(screen.getAllByText(listing.status).length).toBeGreaterThan(0);
    }
  });

  it('retrieves a new snapshot when Refresh is pressed', async () => {
    const overview = jest.spyOn(mockBackend.admin, 'overview');
    await renderRouter(APP_DIR, { initialUrl: '/admin' });

    expect(overview).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByText('Refresh'));

    await waitFor(() => expect(overview).toHaveBeenCalledTimes(2));
    expect(screen.getByText(/Snapshot/)).toBeTruthy();
  });

  it('shows the backend error and retry action when the snapshot fails', async () => {
    jest
      .spyOn(mockBackend.admin, 'overview')
      .mockRejectedValueOnce(new Error('Snapshot unavailable'));
    await renderRouter(APP_DIR, { initialUrl: '/admin' });

    expect(await screen.findByText('Snapshot unavailable')).toBeTruthy();
    expect(screen.getByText('Try again')).toBeTruthy();
  });
});
