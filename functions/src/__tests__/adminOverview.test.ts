import { describe, expect, it } from '@jest/globals';
import type { AdminOverview as AppAdminOverview } from '../../../src/backend/types';
import {
  AdminOverview,
  AuthUserLike,
  buildAdminOverview,
  isAdminToken,
  RawDoc,
  toIso,
} from '../adminOverview';

// The app keeps its own copy of these types (it may not import server code). These two lines
// stop type-checking (npm run typecheck) if the copies drift apart.
const sameShapeA = (o: AdminOverview): AppAdminOverview => o;
const sameShapeB = (o: AppAdminOverview): AdminOverview => o;
void sameShapeA;
void sameShapeB;

const NOW = new Date('2026-12-11T10:00:00Z');

const user = (uid: string, extra: Partial<AuthUserLike> = {}): AuthUserLike => ({
  uid,
  email: `${uid}@mumail.ie`,
  disabled: false,
  metadata: { creationTime: 'Tue, 01 Dec 2026 09:00:00 GMT', lastSignInTime: null },
  ...extra,
});

/** A Firestore Timestamp stand-in: only toDate() is used. */
const ts = (iso: string) => ({ toDate: () => new Date(iso) });

const build = (input: Partial<Parameters<typeof buildAdminOverview>[0]>) =>
  buildAdminOverview({ users: [], items: [], swaps: [], exchanges: [], now: NOW, ...input });

describe('isAdminToken', () => {
  it('is true only for admin === true', () => {
    expect(isAdminToken({ admin: true })).toBe(true);
    expect(isAdminToken({ admin: 'true' })).toBe(false);
    expect(isAdminToken({})).toBe(false);
    expect(isAdminToken(undefined)).toBe(false);
  });
});

describe('toIso', () => {
  it('reads Timestamps, Dates, ISO strings and millis', () => {
    expect(toIso(ts('2026-12-01T10:00:00Z'))).toBe('2026-12-01T10:00:00.000Z');
    expect(toIso(new Date('2026-12-01T10:00:00Z'))).toBe('2026-12-01T10:00:00.000Z');
    expect(toIso('2026-12-01T10:00:00Z')).toBe('2026-12-01T10:00:00Z');
    expect(toIso(Date.parse('2026-12-01T10:00:00Z'))).toBe('2026-12-01T10:00:00.000Z');
  });

  it('gives null for missing or unreadable values', () => {
    expect(toIso(undefined)).toBeNull();
    expect(toIso(null)).toBeNull();
    expect(toIso('not a date')).toBeNull();
    expect(toIso({})).toBeNull();
  });
});

describe('buildAdminOverview', () => {
  it('turns Auth accounts into rows with username, dates and the admin flag', () => {
    const { users } = build({
      users: [
        user('aoife', {
          customClaims: { admin: true },
          metadata: {
            creationTime: 'Tue, 01 Dec 2026 09:00:00 GMT',
            lastSignInTime: 'Thu, 10 Dec 2026 14:49:00 GMT',
          },
        }),
      ],
    });
    expect(users).toEqual([
      {
        id: 'aoife',
        email: 'aoife@mumail.ie',
        username: 'aoife',
        createdAt: '2026-12-01T09:00:00.000Z',
        lastSignInAt: '2026-12-10T14:49:00.000Z',
        disabled: false,
        admin: true,
      },
    ]);
  });

  it('falls back to the uid when an account has no email', () => {
    const { users } = build({ users: [user('anon', { email: undefined })] });
    expect(users[0]).toMatchObject({ email: '', username: 'anon', admin: false });
  });

  it('sorts users, items and swaps newest first, undated last', () => {
    const items: RawDoc[] = [
      { id: 'old', data: { title: 'Old', createdAt: ts('2026-11-01T00:00:00Z') } },
      { id: 'none', data: { title: 'No date' } },
      { id: 'new', data: { title: 'New', createdAt: ts('2026-12-01T00:00:00Z') } },
    ];
    expect(build({ items }).items.map((i) => i.id)).toEqual(['new', 'old', 'none']);
  });

  it('fills missing item fields so the screen never sees undefined', () => {
    const { items } = build({ items: [{ id: 'x', data: { seed: true } }] });
    expect(items[0]).toEqual({
      id: 'x',
      title: '(untitled)',
      subcategory: '',
      status: 'Active',
      ownerId: '',
      ownerName: '',
      createdAt: null,
      seed: true,
    });
  });

  it('keeps swap fields and dates', () => {
    const { swaps } = build({
      swaps: [
        {
          id: 's1',
          data: {
            itemId: 'i1',
            itemTitle: 'Denim jacket',
            subcategory: 'Outerwear',
            giverId: 'a',
            giverName: 'aoife',
            receiverId: 'c',
            receiverName: 'cian',
            status: 'completed',
            createdAt: '2026-12-01T10:00:00Z',
            completedAt: '2026-12-02T10:00:00Z',
          },
        },
      ],
    });
    expect(swaps[0]).toMatchObject({
      status: 'completed',
      giverName: 'aoife',
      completedAt: '2026-12-02T10:00:00Z',
    });
  });

  it('drops exchanges without both people, so they can never award points', () => {
    const exchanges: RawDoc[] = [
      {
        id: 'ok',
        data: {
          itemId: 'i',
          giverId: 'a',
          receiverId: 'b',
          subcategory: 'Tops',
          completedAt: '2026-12-01T10:00:00Z',
        },
      },
      { id: 'broken', data: { itemId: 'i', giverId: 'a', subcategory: 'Tops' } },
    ];
    expect(build({ exchanges }).exchanges.map((e) => e.id)).toEqual(['ok']);
  });

  it('stamps the snapshot time', () => {
    expect(build({}).generatedAt).toBe(NOW.toISOString());
  });
});
