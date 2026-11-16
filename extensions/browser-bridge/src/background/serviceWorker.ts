import { TrackedTab, shouldDiscardTab } from './discardEngine';

/** In-memory cache of tab activity timestamps */
const tabActivityMap = new Map<number, number>();

/** Native messaging port connected to Voltzity Desktop */
let nativePort: chrome.runtime.Port | null = null;

/** Attempts connection to Voltzity Desktop via Native Messaging */
function connectDesktopHost() {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime?.connectNative) {
      nativePort = chrome.runtime.connectNative('com.voltzity.bridge');
      nativePort.onMessage.addListener((msg) => {
        console.log('[Voltzity Extension] Message from Desktop host:', msg);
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
      runTabDiscardCycle(15);
    }
  });

  // Connect native host on startup
  connectDesktopHost();
}
