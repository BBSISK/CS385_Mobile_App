import { describe, expect, it } from '@jest/globals';
import {
  cancel,
  checkCanRequest,
  confirmHandOver,
  exchangeFor,
  isOpen,
  otherPerson,
  respond,
  roleIn,
  Swap,
  waitingForOther,
} from '../swaps';

const base: Swap = {
  id: 's1',
  itemId: 'i1',
  itemTitle: 'Wool coat',
  subcategory: 'Outerwear',
  giverId: 'gina',
  giverName: 'gina',
  receiverId: 'ross',
  receiverName: 'ross',
  pickup: 'Library',
  status: 'requested',
  giverConfirmed: false,
  receiverConfirmed: false,
  createdAt: '2026-12-02T10:00:00Z',
};
const accepted: Swap = { ...base, status: 'accepted' };

describe('requesting', () => {
  const item = { id: 'i1', ownerId: 'gina', status: 'Active' };

  it('allows a request for someone else’s active item', () => {
    expect(() => checkCanRequest(item, 'ross', [])).not.toThrow();
  });

  it('refuses your own item, swapped items, demo items and repeat requests', () => {
    expect(() => checkCanRequest(item, 'gina', [])).toThrow('your own item');
    expect(() => checkCanRequest({ ...item, status: 'Completed' }, 'ross', [])).toThrow(
      'already been swapped',
    );
    expect(() => checkCanRequest({ id: 'x', status: 'Active' }, 'ross', [])).toThrow('demo item');
    expect(() => checkCanRequest(item, 'ross', [base])).toThrow('already requested');
  });

  it('allows asking again after a request was declined', () => {
    expect(() => checkCanRequest(item, 'ross', [{ ...base, status: 'declined' }])).not.toThrow();
  });
});

describe('replying', () => {
  it('lets the owner accept or decline', () => {
    expect(respond(base, 'gina', true).status).toBe('accepted');
    expect(respond(base, 'gina', false).status).toBe('declined');
  });

  it('only lets the owner reply, and only once', () => {
    expect(() => respond(base, 'ross', true)).toThrow('Only the owner');
    expect(() => respond(accepted, 'gina', true)).toThrow('already been answered');
  });
});

describe('confirming the hand-over', () => {
  const now = new Date('2026-12-03T12:00:00Z');

  it('waits for the second person after one confirms', () => {
    const one = confirmHandOver(accepted, 'ross', now);
    expect(one).toMatchObject({
      status: 'accepted',
      receiverConfirmed: true,
      giverConfirmed: false,
    });
    expect(waitingForOther(one, 'ross')).toBe(true);
    expect(waitingForOther(one, 'gina')).toBe(false);
  });

  it('completes when both have confirmed, in either order', () => {
    const done = confirmHandOver(confirmHandOver(accepted, 'gina', now), 'ross', now);
    expect(done).toMatchObject({ status: 'completed', completedAt: now.toISOString() });
    expect(isOpen(done)).toBe(false);
  });

  it('needs the owner to accept first, and only people in the swap can confirm', () => {
    expect(() => confirmHandOver(base, 'ross')).toThrow('accept first');
    expect(() => confirmHandOver(accepted, 'stranger')).toThrow('not part of this swap');
  });

  it('confirming twice changes nothing', () => {
    const once = confirmHandOver(accepted, 'ross', now);
    expect(confirmHandOver(once, 'ross', now)).toEqual(once);
  });
});

describe('cancelling', () => {
  it('lets either person cancel an open swap, but not a finished one', () => {
    expect(cancel(base, 'ross').status).toBe('cancelled');
    expect(cancel(accepted, 'gina').status).toBe('cancelled');
    expect(() => cancel({ ...base, status: 'completed' }, 'gina')).toThrow('already closed');
    expect(() => cancel(base, 'stranger')).toThrow('not part');
  });
});

describe('points', () => {
  it('records one exchange for a completed swap, using the swap id', () => {
    const done = confirmHandOver(confirmHandOver(accepted, 'gina'), 'ross');
    expect(exchangeFor(done)).toMatchObject({
      id: 's1',
      itemId: 'i1',
      giverId: 'gina',
      receiverId: 'ross',
      subcategory: 'Outerwear',
    });
  });

  it('refuses to record points for a swap that isn’t completed', () => {
    expect(() => exchangeFor(accepted)).toThrow('Only a completed swap');
  });
});

describe('helpers', () => {
  it('knows each person’s role and the other person’s name', () => {
    expect(roleIn(base, 'gina')).toBe('giver');
    expect(roleIn(base, 'ross')).toBe('receiver');
    expect(roleIn(base, 'x')).toBeNull();
    expect(otherPerson(base, 'gina')).toBe('ross');
    expect(otherPerson(base, 'ross')).toBe('gina');
  });
});
