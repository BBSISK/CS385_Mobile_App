import { describe, expect, it } from '@jest/globals';
import type { AdminOverview } from '../../backend/types';
import { summariseAdmin } from '../admin';
import { buildLedger, summariseCampus, summariseForUser } from '../ledger';

const overview: AdminOverview = {
  generatedAt: '2026-12-11T10:00:00.000Z',
  users: [
    {
      id: 'a',
      email: 'aoife@mumail.ie',
      username: 'aoife',
      createdAt: '2026-10-01T00:00:00Z',
      lastSignInAt: '2026-12-10T09:00:00Z', // within 7 days
      disabled: false,
      admin: true,
    },
    {
      id: 'c',
      email: 'cian@mumail.ie',
      username: 'cian',
      createdAt: '2026-10-02T00:00:00Z',
      lastSignInAt: '2026-11-01T09:00:00Z', // too long ago
      disabled: false,
      admin: false,
    },
    {
      id: 'n',
      email: 'niamh@mumail.ie',
      username: 'niamh',
      createdAt: '2026-10-03T00:00:00Z',
      lastSignInAt: null,
      disabled: false,
      admin: false,
    },
  ],
  items: [
    {
      id: 'i1',
      title: 'Coat',
      subcategory: 'Outerwear',
      status: 'Completed',
      ownerId: 'a',
      ownerName: 'aoife',
      createdAt: null,
      seed: false,
    },
    {
      id: 'i2',
      title: 'Tee',
      subcategory: 'Tops',
      status: 'Active',
      ownerId: 'a',
      ownerName: 'aoife',
      createdAt: null,
      seed: false,
    },
    {
      id: 'i3',
      title: 'Jeans',
      subcategory: 'Bottoms',
      status: 'Active',
      ownerId: 'c',
      ownerName: 'cian',
      createdAt: null,
      seed: false,
    },
  ],
  swaps: [
    {
      id: 's1',
      itemId: 'i1',
      itemTitle: 'Coat',
      subcategory: 'Outerwear',
      giverId: 'a',
      giverName: 'aoife',
      receiverId: 'c',
      receiverName: 'cian',
      status: 'completed',
      createdAt: '2026-12-01T00:00:00Z',
      completedAt: '2026-12-02T00:00:00Z',
    },
    {
      id: 's2',
      itemId: 'i2',
      itemTitle: 'Tee',
      subcategory: 'Tops',
      giverId: 'a',
      giverName: 'aoife',
      receiverId: 'n',
      receiverName: 'niamh',
      status: 'requested',
      createdAt: '2026-12-03T00:00:00Z',
      completedAt: null,
    },
    {
      id: 's3',
      itemId: 'i3',
      itemTitle: 'Jeans',
      subcategory: 'Bottoms',
      giverId: 'c',
      giverName: 'cian',
      receiverId: 'n',
      receiverName: 'niamh',
      status: 'accepted',
      createdAt: '2026-12-04T00:00:00Z',
      completedAt: null,
    },
    {
      id: 's4',
      itemId: 'i3',
      itemTitle: 'Jeans',
      subcategory: 'Bottoms',
      giverId: 'c',
      giverName: 'cian',
      receiverId: 'a',
      receiverName: 'aoife',
      status: 'declined',
      createdAt: '2026-12-05T00:00:00Z',
      completedAt: null,
    },
  ],
  exchanges: [
    {
      id: 's1',
      itemId: 'i1',
      giverId: 'a',
      receiverId: 'c',
      subcategory: 'Outerwear',
      completedAt: '2026-12-02T00:00:00Z',
    },
  ],
};

describe('summariseAdmin', () => {
  const summary = summariseAdmin(overview);
  const ledger = buildLedger(overview.exchanges);

  it('counts users, admins and recent sign-ins', () => {
    expect(summary.totals).toMatchObject({ users: 3, admins: 1, activeLast7Days: 1 });
  });

  it('counts listings and swaps by status', () => {
    expect(summary.totals).toMatchObject({
      listings: 3,
      activeListings: 2,
      swaps: 4,
      completedSwaps: 1,
      openSwaps: 2,
    });
    expect(summary.swapsByStatus).toEqual({ completed: 1, requested: 1, accepted: 1, declined: 1 });
    expect(summary.listingsByStatus).toEqual({ Completed: 1, Active: 2 });
  });

  it('issues credits with the same rules as Profile and the campus total', () => {
    const campus = summariseCampus(ledger);
    expect(summary.totals.pointsAwarded).toBe(campus.pointsAwarded);
    expect(summary.totals.kgCo2e).toBe(campus.kgCo2e);
    // both people earn the full points
    expect(summary.credits).toHaveLength(2);
    expect(summary.credits[0].points).toBe(summary.credits[1].points);
  });

  it('gives each user the points Profile shows them, most points first', () => {
    for (const u of summary.users) {
      expect(u.points).toBe(summariseForUser(ledger, u.id).points);
    }
    expect(summary.users.at(-1)).toMatchObject({ username: 'niamh', points: 0 });
    expect(summary.users.find((u) => u.id === 'a')).toMatchObject({ itemsGiven: 1, listings: 2 });
  });

  it('names who got each credit', () => {
    expect(summary.credits.map((c) => `${c.username}:${c.role}`).sort()).toEqual([
      'aoife:giver',
      'cian:receiver',
    ]);
    expect(summary.credits[0].subcategory).toBe('Outerwear');
  });

  it('is all zeros on an empty project', () => {
    const empty = summariseAdmin({ ...overview, users: [], items: [], swaps: [], exchanges: [] });
    expect(empty.totals).toMatchObject({ users: 0, pointsAwarded: 0, kgCo2e: 0, openSwaps: 0 });
    expect(empty.credits).toEqual([]);
  });
});
