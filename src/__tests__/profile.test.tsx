import { describe, expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { completedExchanges } from '../constants/mockExchanges';
import { notifications, reviews, user } from '../constants/mockData';
import { buildLedger, summariseForUser } from '../lib/ledger';

// Keep screen tests on the in-memory backend even when the developer's root .env.local
// selects Firebase. The app route is loaded when renderRouter starts.
process.env.EXPO_PUBLIC_BACKEND = 'mock';

const APP_DIR = './src/app';
const expectedCarbon = summariseForUser(buildLedger(completedExchanges), user.username);

describe('Profile screen', () => {
  it('displays profile information and calculated carbon statistics', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/profile' });

    expect(screen.getByText(`Hello, @${user.username}`)).toBeTruthy();
    expect(screen.getByText(expectedCarbon.points.toLocaleString())).toBeTruthy();
    expect(screen.getByText(String(expectedCarbon.itemsGiven))).toBeTruthy();
    expect(screen.getByText(String(expectedCarbon.kgCo2e))).toBeTruthy();
    expect(screen.getByText('kg CO₂e')).toBeTruthy();

    // Review values are demo profile fixtures, separate from the calculated ledger totals.
    expect(screen.getByText(user.reviewAverage.toFixed(1))).toBeTruthy();
  });

  it('displays the demo review fixtures in the Reviews section', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/profile?section=Reviews' });

    expect(screen.getByText(`(${user.reviewCount})`)).toBeTruthy();
    for (const review of reviews) {
      expect(screen.getByText(review.user)).toBeTruthy();
      expect(screen.getByText(review.time)).toBeTruthy();
    }
  });

  it('displays notifications and opens request notifications to Wardrobe', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/profile?section=Notifications' });

    const request = screen.getByText(
      /randomuser99 has requested to pick up your item\.[\s\S]*Tap to schedule collection!/,
    );
    expect(request).toBeTruthy();
    expect(screen.getByText(notifications[0].time)).toBeTruthy();
    expect(screen.getByText(`${notifications[1].user} liked your item!`)).toBeTruthy();

    await fireEvent.press(request);
    expect(screen).toHavePathname('/wardrobe');
  });

  it('switches between profile sections and preserves profile navigation', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/profile' });

    await fireEvent.press(screen.getByText('Reviews'));
    expect(screen).toHavePathname('/profile');
    expect(screen).toHaveSearchParams({ section: 'Reviews' });
    expect(screen.getByText(`(${user.reviewCount})`)).toBeTruthy();

    await fireEvent.press(screen.getByText('Notifications'));
    expect(screen).toHavePathname('/profile');
    expect(screen).toHaveSearchParams({ section: 'Notifications' });
    expect(
      screen.getByText(
        /randomuser99 has requested to pick up your item\.[\s\S]*Tap to schedule collection!/,
      ),
    ).toBeTruthy();
  });
});
