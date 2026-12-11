import { describe, expect, it, jest } from '@jest/globals';
import { mockBackend } from '../mock';
import { formatUploaded, Item, usernameFromEmail } from '../types';

// The rules every backend must follow (see src/backend/types.ts), checked on the mock.
// The Firebase backend should pass the same checks against a test project.
describe('backend contract (mock)', () => {
  it('sends the current items straight away when subscribing', () => {
    const onItems = jest.fn();
    const stop = mockBackend.items.subscribe(onItems, jest.fn());
    expect(onItems).toHaveBeenCalledTimes(1);
    stop();
  });

  it('sends the new list, newest first, when an item is created', async () => {
    const onItems = jest.fn<(items: Item[]) => void>();
    const stop = mockBackend.items.subscribe(onItems, jest.fn());
    const created = await mockBackend.items.create(
      {
        title: 'Scarf',
        condition: 'Good',
        size: 'One size',
        category: 'Women',
        subcategory: 'Accessories',
        status: 'Active',
        description: '',
        pickup: 'Library',
      },
      'someone',
    );
    expect(created).toMatchObject({ title: 'Scarf', ownerId: 'someone' });
    expect(onItems.mock.lastCall?.[0][0]).toEqual(created);
    stop();
  });

  it('tells auth listeners about sign out and sign in', async () => {
    const onAuth = jest.fn();
    const stop = mockBackend.auth.onAuthChange(onAuth);
    await mockBackend.auth.signOut();
    await mockBackend.auth.signIn('a@mumail.ie', 'pw');
    expect(onAuth.mock.calls.map(([u]) => (u ? 'in' : 'out'))).toEqual(['in', 'out', 'in']);
    stop();
  });

  it('accepts a password reset for a valid email and rejects a bad one', async () => {
    await expect(mockBackend.auth.resetPassword('a@mumail.ie')).resolves.toBeUndefined();
    await expect(mockBackend.auth.resetPassword('not-an-email')).rejects.toThrow(
      'That email address doesn’t look right.',
    );
  });

  it('rejects sign in without a password, with a readable message', async () => {
    await expect(mockBackend.auth.signIn('a@mumail.ie', '')).rejects.toThrow(
      'Enter your email and password.',
    );
  });
});

describe('shared helpers', () => {
  it('turns an email into a username', () => {
    expect(usernameFromEmail('jane.doe.2026@mumail.ie')).toBe('jane.doe.2026');
  });

  it('formats upload times', () => {
    const now = new Date('2026-12-01T12:00:00Z');
    expect(formatUploaded(undefined, now)).toBe('Just now');
    expect(formatUploaded(new Date('2026-12-01T11:45:00Z'), now)).toBe('15 min ago');
    expect(formatUploaded(new Date('2026-12-01T09:00:00Z'), now)).toBe('3 h ago');
    expect(formatUploaded(new Date('2026-11-20T09:00:00Z'), now)).toBe('20 Nov');
  });
});

describe('mock admin', () => {
  it('lets the demo user (the demo admin) see the dashboard, and nobody else', async () => {
    await mockBackend.auth.signIn('anything@mumail.ie', 'pw');
    expect(await mockBackend.admin.isAdmin()).toBe(true);
    const overview = await mockBackend.admin.overview();
    expect(overview.users.length).toBeGreaterThan(0);
    expect(overview.exchanges.length).toBeGreaterThan(0);

    await mockBackend.auth.signIn('randomuser99@mumail.ie', 'pw');
    expect(await mockBackend.admin.isAdmin()).toBe(false);
    await expect(mockBackend.admin.overview()).rejects.toThrow('Only MintedMU admins');
    mockBackend.reset();
  });
});
