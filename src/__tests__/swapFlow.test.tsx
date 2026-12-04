import { describe, expect, it } from '@jest/globals';
import { act, fireEvent, renderHook, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { useCarbonSummary } from '../api/carbon';
import { mockBackend } from '../backend/mock';
import { estimateImpact } from '../lib/carbon';

const APP_DIR = './src/app';
const WAIT = { timeout: 4000 };

async function signInAs(email: string) {
  await act(async () => {
    await mockBackend.auth.signOut();
    await mockBackend.auth.signIn(email, 'pw');
  });
}

async function openRequests(view: 'Upcoming' | 'Requests' | 'History') {
  await renderRouter(APP_DIR, { initialUrl: '/wardrobe?section=Scheduled' });
  await fireEvent.press(screen.getByText(view));
}

describe('swap flow', () => {
  it('goes request → accept → both confirm → points, played by both students', async () => {
    const points = estimateImpact('Outerwear')!.points; // Denim jacket is Outerwear
    const before = (await renderHook(() => useCarbonSummary('username123'))).result.current.data;

    // 1. username123 requests randomuser99's Denim jacket
    await renderRouter(APP_DIR, { initialUrl: '/item/1' });
    await fireEvent.press(screen.getByText('Request'));
    expect(await screen.findByText('Waiting for @randomuser99 to reply', {}, WAIT)).toBeTruthy();

    // 2. randomuser99 accepts it
    await signInAs('randomuser99@mumail.ie');
    await openRequests('Requests');
    expect(screen.getByText('@username123 wants your Denim jacket')).toBeTruthy();
    await fireEvent.press(screen.getAllByText('Accept')[0]);

    // 3. randomuser99 confirms the hand-over first
    await fireEvent.press(screen.getByText('Upcoming'));
    await fireEvent.press(screen.getByText('Confirm hand-over'));
    expect(
      await screen.findByText('You’ve confirmed. Waiting for @username123 to confirm.', {}, WAIT),
    ).toBeTruthy();

    // 4. username123 confirms too: the swap completes and points are awarded
    await signInAs('username123@mumail.ie');
    await renderRouter(APP_DIR, { initialUrl: '/item/1' });
    await fireEvent.press(screen.getByText('Confirm hand-over'));

    const after = (await renderHook(() => useCarbonSummary('username123'))).result.current.data;
    expect(after.points).toBe(before.points + points);
    expect(after.itemsReceived).toBe(before.itemsReceived + 1);

    // The jacket is off the market
    await renderRouter(APP_DIR, { initialUrl: '/' });
    expect(screen.queryByText('Denim jacket')).toBeNull();
  });

  it('lets the owner decline a request', async () => {
    await openRequests('Requests');
    expect(screen.getByText('@randomuser99 wants your Running shorts')).toBeTruthy();

    await fireEvent.press(screen.getByText('Decline'));
    await fireEvent.press(screen.getByText('History'));

    expect(screen.getByText('You declined')).toBeTruthy();
  });

  it('shows accepted swaps under Upcoming with the pick-up place', async () => {
    await openRequests('Upcoming');

    expect(screen.getByText('Rugby jersey from @anotheruser03')).toBeTruthy();
    expect(screen.getByText('Pick up: Library entrance, 5pm on Fridays')).toBeTruthy();
    expect(screen.getByText('Confirm hand-over')).toBeTruthy();
  });

  it('won’t let you request the same item twice', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/item/1' });
    await fireEvent.press(screen.getByText('Request'));

    // The button is replaced by the request's status, so there's nothing to tap again
    expect(await screen.findByText('Cancel request', {}, WAIT)).toBeTruthy();
    expect(screen.queryByText('Request')).toBeNull();
  });
});
