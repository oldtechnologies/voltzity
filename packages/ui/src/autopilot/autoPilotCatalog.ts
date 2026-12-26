/**
 * Shared Auto-Pilot domain types, rule catalog, and sleep-policy helpers
 * used across Desktop and Mobile Auto-Pilot views.
 */

/** Supported Auto-Pilot rule categories. */
export type AutoPilotCategory = 'Battery' | 'Memory' | 'Apps' | 'Storage';

/** Global background app sleep aggressiveness policy. */
export type AppSleepPolicy = 'smart' | 'aggressive' | 'never';

/** Representation of an automated optimization rule. */
export interface AutoPilotRule {
  /** Numeric identifier for the rule. */
  id: number;
  /** Domain category matching Desktop & Mobile Auto Pilot. */
  category: AutoPilotCategory;
  /** Friendly title describing rule target. */
  name: string;
  /** Trigger condition for execution. */
  trigger: string;
  /** Action executed when condition meets criteria. */
  action: string;
  /** Whether the rule is actively monitored. */
  enabled: boolean;
}

/** Display labels for global app sleep policies. */
export const APP_SLEEP_POLICY_LABELS: Record<AppSleepPolicy, string> = {
  smart: 'Smart (15m)',
  aggressive: 'Aggressive',
  never: 'Never Sleep',
};

/** Ordered cycle sequence for sleep policy toggle button. */
const NEXT_SLEEP_POLICY: Record<AppSleepPolicy, AppSleepPolicy> = {
  smart: 'aggressive',
  aggressive: 'never',
  never: 'smart',
};

/**
 * Advances the global app sleep policy to the next preset.
 *
 * @param current - Current sleep policy.
 * @returns Next sleep policy in cycle.
 */
export function cycleSleepPolicy(current: AppSleepPolicy): AppSleepPolicy {
  return NEXT_SLEEP_POLICY[current];
}

/**
 * Builds the default Auto-Pilot rule catalog with lock-aware initial state.
 *
 * @param isLocked - Whether Pro automation is locked for the active user.
 * @returns Ordered list of default Auto-Pilot rules.
 */
export function createDefaultAutoPilotRules(isLocked: boolean): AutoPilotRule[] {
  return [
    {
      id: 1,
      category: 'Battery',
      name: 'Auto Low Power / Eco-Mode',
      trigger: 'When battery drops below 20% on battery power',
      action: 'Hibernate idle background apps to conserve battery life',
      enabled: !isLocked,
    },
    {
      id: 2,
      category: 'Battery',
      name: 'Battery Longevity Desk Protection',
      trigger: 'When connected to continuous AC desk power',
      action: 'Enforce 80% desk protection policy & reduce background wakeups',
      enabled: !isLocked,
    },
    {
      id: 3,
      category: 'Memory',
      name: 'Auto Memory Compaction & Swap Guard',
      trigger: 'When system memory crosses 80%',
      action: 'Trim inactive app heap caches and prevent SSD swap thrashing',
      enabled: !isLocked,
    },
    {
      id: 4,
      category: 'Memory',
      name: 'Emergency Memory Relief',
      trigger: 'When system memory crosses 85%',
      action: 'Hibernate top idle background apps to immediately free RAM',
      enabled: !isLocked,
    },
    {
      id: 6,
      category: 'Apps',
      name: 'Orphaned Helper Process Sweeper',
      trigger: 'Whenever an application is quit',
      action: 'Cleanly suspend lingering background helper daemons',
      enabled: !isLocked,
    },
    {
      id: 7,
      category: 'Storage',
      name: 'Nightly Developer Bloat Clean',
      trigger: 'Every day at 03:00 AM',
      action: 'Clean old node_modules & target/ untouched for > 30 days',
      enabled: false,
    },
    {
      id: 8,
      category: 'Storage',
      name: 'Trash Auto-Empty Guard',
      trigger: 'When Trash volume exceeds 10 GB',
      action: 'Safely purge files trashed more than 30 days ago',
      enabled: false,
    },
  ];
}
