import { TrackedTab, shouldDiscardTab } from './discardEngine';

/** In-memory cache of tab activity timestamps */
const tabActivityMap = new Map<number, number>();

/** Native messaging port connected to Voltzity Desktop */
let nativePort: chrome.runtime.Port | null = null;

/**
 * Validates and handles an incoming Native Messaging payload from Voltzity Desktop.
 */
export function handleNativeMessage(msg: unknown): { handled: boolean; action?: string } {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
    console.warn('[Voltzity Extension] Rejected malformed native message');
    return { handled: false };
  }
  const action = (msg as { action?: unknown }).action;
  if (action !== 'ping' && action !== 'discard_tabs') {
    console.warn('[Voltzity Extension] Rejected unknown native action:', String(action));
    return { handled: false };
  }
  if (action === 'discard_tabs') {
    const idleMinutes = typeof (msg as { idleMinutes?: unknown }).idleMinutes === 'number'
      ? Math.max(1, (msg as { idleMinutes: number }).idleMinutes)
      : 15;
    void runTabDiscardCycle(idleMinutes).catch((err) => {
      console.warn('[Voltzity Extension] Native discard cycle failed:', err);
    });
  }
  return { handled: true, action };
}

/** Attempts connection to Voltzity Desktop via Native Messaging */
function connectDesktopHost() {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime?.connectNative) {
      nativePort = chrome.runtime.connectNative('com.voltzity.bridge');
      nativePort.onMessage.addListener((msg) => {
        handleNativeMessage(msg);
      });
      nativePort.onDisconnect.addListener(() => {
        console.log('[Voltzity Extension] Native host disconnected. Operating in standalone mode.');
        nativePort = null;
      });
    }
  } catch (err) {
    console.warn('[Voltzity Extension] Could not connect to native messaging host:', err);
    nativePort = null;
  }
}

// Track tab activation
if (typeof chrome !== 'undefined' && chrome.tabs) {
  chrome.tabs.onActivated.addListener((activeInfo) => {
    tabActivityMap.set(activeInfo.tabId, Date.now());
  });

  chrome.tabs.onRemoved.addListener((tabId) => {
    tabActivityMap.delete(tabId);
  });
}

/**
 * Iterates through open browser tabs and safely unloads eligible idle tabs.
 */
export async function runTabDiscardCycle(idleMinutes: number = 15): Promise<number> {
  if (typeof chrome === 'undefined' || !chrome.tabs?.query) {
    return 0;
  }

  const allTabs = await chrome.tabs.query({});
  const now = Date.now();
  let discardedCount = 0;

  for (const tab of allTabs) {
    if (tab.id === undefined) continue;

    const lastActive = tabActivityMap.get(tab.id) || now;
    const tracked: TrackedTab = {
      id: tab.id,
      url: tab.url,
      title: tab.title,
      active: !!tab.active,
      pinned: !!tab.pinned,
      audible: !!tab.audible,
      discarded: !!tab.discarded,
      lastActiveTimestamp: lastActive,
    };

    if (shouldDiscardTab(tracked, now, idleMinutes)) {
      try {
        await chrome.tabs.discard(tab.id);
        discardedCount++;
      } catch (err) {
        console.warn(`Failed to discard tab ${tab.id}:`, err);
      }
    }
  }

  return discardedCount;
}

// Setup background alarm to check periodically
if (typeof chrome !== 'undefined' && chrome.alarms) {
  chrome.alarms.create('voltzity-tab-check', { periodInMinutes: 5 });
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'voltzity-tab-check') {
      void runTabDiscardCycle(15).catch((err) => {
        console.warn('[Voltzity Extension] Scheduled tab discard failed:', err);
      });
    }
  });

  // Connect native host on startup
  connectDesktopHost();
}
