import { describe, it, expect } from 'vitest';
import { shouldDiscardTab, selectTabsToDiscard, TrackedTab } from '../src/background/discardEngine';

describe('discardEngine', () => {
  const baseTime = 1731750000000;
  const twentyMinsAgo = baseTime - 20 * 60 * 1000;
  const fiveMinsAgo = baseTime - 5 * 60 * 1000;

  it('rejects discarding active focused tab', () => {
    const tab: TrackedTab = {
      id: 1,
      active: true,
      pinned: false,
      audible: false,
      discarded: false,
      lastActiveTimestamp: twentyMinsAgo,
    };
    expect(shouldDiscardTab(tab, baseTime, 15)).toBe(false);
  });

  it('rejects discarding pinned tab', () => {
    const tab: TrackedTab = {
      id: 2,
      active: false,
      pinned: true,
      audible: false,
      discarded: false,
      lastActiveTimestamp: twentyMinsAgo,
    };
    expect(shouldDiscardTab(tab, baseTime, 15)).toBe(false);
  });

  it('rejects discarding audible tab playing music or in meeting', () => {
    const tab: TrackedTab = {
      id: 3,
      active: false,
      pinned: false,
      audible: true,
      discarded: false,
      lastActiveTimestamp: twentyMinsAgo,
    };
    expect(shouldDiscardTab(tab, baseTime, 15)).toBe(false);
  });

  it('rejects discarding already discarded tab', () => {
    const tab: TrackedTab = {
      id: 4,
      active: false,
      pinned: false,
      audible: false,
      discarded: true,
      lastActiveTimestamp: twentyMinsAgo,
    };
    expect(shouldDiscardTab(tab, baseTime, 15)).toBe(false);
  });

  it('rejects tab that is not idle enough', () => {
    const tab: TrackedTab = {
      id: 5,
      active: false,
      pinned: false,
      audible: false,
      discarded: false,
      lastActiveTimestamp: fiveMinsAgo,
    };
    expect(shouldDiscardTab(tab, baseTime, 15)).toBe(false);
  });

  it('approves discarding idle unprotected tab', () => {
    const tab: TrackedTab = {
      id: 6,
      active: false,
      pinned: false,
      audible: false,
      discarded: false,
      lastActiveTimestamp: twentyMinsAgo,
    };
    expect(shouldDiscardTab(tab, baseTime, 15)).toBe(true);
  });

  it('filters candidate batch correctly', () => {
    const tabs: TrackedTab[] = [
      { id: 10, active: true, pinned: false, audible: false, discarded: false, lastActiveTimestamp: twentyMinsAgo },
      { id: 11, active: false, pinned: false, audible: false, discarded: false, lastActiveTimestamp: twentyMinsAgo },
      { id: 12, active: false, pinned: false, audible: true, discarded: false, lastActiveTimestamp: twentyMinsAgo },
      { id: 13, active: false, pinned: false, audible: false, discarded: false, lastActiveTimestamp: twentyMinsAgo },
    ];

    const toDiscard = selectTabsToDiscard(tabs, baseTime, 15);
    expect(toDiscard).toEqual([11, 13]);
  });
});
