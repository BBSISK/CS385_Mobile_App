import { describe, expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { MENU_SECTIONS } from '../components/NavDrawer';
import { estimateImpact } from '../lib/carbon';

// Renders the real app, like navigation.test.tsx, and drives the hamburger menu.
const APP_DIR = './src/app';

async function openMenu(initialUrl = '/') {
  await renderRouter(APP_DIR, { initialUrl });
  await fireEvent.press(screen.getByLabelText('Open menu'));
}

describe('hamburger menu', () => {
  it('opens the drawer with every menu item when the menu icon is tapped', async () => {
    await openMenu();

    for (const section of MENU_SECTIONS) {
      for (const link of section.links) {
        expect(screen.getByText(link.label)).toBeTruthy();
      }
    }
    expect(screen.getByText('Sign out')).toBeTruthy();
  });

  it('opens the carbon explainer, with points matching the calculator', async () => {
    await openMenu('/browse');

    await fireEvent.press(screen.getByText('How carbon credits work'));

    expect(screen).toHavePathname('/carbon-info');
    // Outerwear row in the table uses the same numbers as the calculator
    expect(screen.getByText(`${estimateImpact('Outerwear')!.points}`)).toBeTruthy();
  });

  it('opens Profile straight on the Notifications section', async () => {
    await openMenu();

    await fireEvent.press(screen.getByText('Notifications'));

    expect(screen).toHavePathname('/profile');
    expect(screen).toHaveSearchParams({ section: 'Notifications' });
  });

  it('opens Wardrobe straight on Scheduled swaps', async () => {
    await openMenu();

    await fireEvent.press(screen.getByText('Scheduled swaps'));

    expect(screen).toHavePathname('/wardrobe');
    expect(screen).toHaveSearchParams({ section: 'Scheduled' });
  });

  it.each([
    ['Settings', '/settings', 'Usual pick-up point'],
    ['Help & FAQ', '/help', 'How do I list an item?'],
    ['About MintedMU', '/about', 'Campus impact so far'],
    ['Sign out', '/login', 'Welcome back'],
  ])('opens %s', async (label, path, content) => {
    await openMenu();

    await fireEvent.press(screen.getByText(label));

    expect(screen).toHavePathname(path);
    expect(screen.getByText(content)).toBeTruthy();
  });
});
