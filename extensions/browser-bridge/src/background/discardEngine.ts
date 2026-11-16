/**
 * Representation of a browser tab with activity and state metadata.
 */
export interface TrackedTab {
  /** Chrome tab ID. */
  id: number;
  /** Page URL. */
  url?: string;
  /** Tab title. */
  title?: string;
  /** Whether tab is currently active/focused in its window. */
  active: boolean;
  /** Whether tab is pinned. */
  pinned: boolean;
  /** Whether tab is currently playing audio (e.g. YouTube, Spotify, Meet). */
  audible: boolean;
  /** Whether tab is already unloaded/discarded. */
  discarded: boolean;
  /** Timestamp when user last focused or interacted with this tab. */
  lastActiveTimestamp: number;
}

/**
 * Checks whether a tab is eligible for native memory discarding.
 *
 * @param tab - Target tab to evaluate.
 * @param now - Current wall-clock timestamp in milliseconds.
 * @param idleThresholdMinutes - Idle minutes required before tab is eligible.
 * @returns true if tab should be discarded, false if protected.
 */
export function shouldDiscardTab(
  tab: TrackedTab,
  now: number,
  idleThresholdMinutes: number = 15
): boolean {
  // Never discard the active / focused tab
  if (tab.active) {
    return false;
  }

  // Never discard pinned tabs
  if (tab.pinned) {
    return false;
  }

  // Never discard tabs currently playing audio (calls, videos, music)
  if (tab.audible) {
    return false;
  }

  // Skip already discarded tabs
  if (tab.discarded) {
    return false;
  }

  // Check idle inactivity duration
  const idleMs = now - tab.lastActiveTimestamp;
  const thresholdMs = idleThresholdMinutes * 60 * 1000;

  return idleMs >= thresholdMs;
}

/**
 * Scans a list of tracked tabs and identifies all candidate tabs eligible for discarding.
 *
 * @param tabs - Array of tracked browser tabs.
 * @param now - Current timestamp.
 * @param idleThresholdMinutes - Idle threshold in minutes.
 * @returns Array of candidate tab IDs to discard.
 */
export function selectTabsToDiscard(
  tabs: TrackedTab[],
  now: number,
  idleThresholdMinutes: number = 15
): number[] {
  return tabs
    .filter((tab) => shouldDiscardTab(tab, now, idleThresholdMinutes))
    .map((tab) => tab.id);
}
