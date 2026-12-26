import type { UserRole } from '../auth/rolePolicy';

export type { UserRole };

/**
 * Supported authentication providers.
 */
export type AuthProviderKind = 'password' | 'google' | 'facebook' | 'email';

/**
 * Document schema for `users/{uid}`.
 */
export interface UserProfileDoc {
  /** Firebase Auth UID (must match document ID). */
  uid: string;
  /** Normalized handle (4-20 alphanumeric/underscore chars). */
  username: string;
  /** User display name. */
  name: string;
  /** Primary email address. */
  email: string;
  /** Authentication provider used. */
  provider: AuthProviderKind;
  /** All linked authentication providers for this account. */
  linkedProviders?: AuthProviderKind[];
  /** Whether the user has already used their one-time lifetime username edit. */
  hasChangedUsername?: boolean;
  /** Entitlement role (defaults to 'free' on client creation). */
  role: UserRole;
  /** Creation ISO timestamp or Firestore server timestamp. */
  createdAt: unknown;
  /** Last update ISO timestamp or Firestore server timestamp. */
  updatedAt: unknown;
}

/**
 * Document schema for `users/{uid}/devices/{deviceId}`.
 */
export interface DeviceDoc {
  /** Deterministic composite device identifier. */
  deviceId: string;
  /** Device display name (e.g. "MacBook Pro"). */
  name: string;
  /** Operating system ("macOS", "Windows", "Linux", "Android", "iOS"). */
  os: string;
  /** CPU architecture ("arm64", "x64"). */
  arch: string;
  /** Installed Voltzity app version. */
  appVersion: string;
  /** Last heartbeat timestamp. */
  lastSeenAt: unknown;
}

/**
 * Document schema for `users/{uid}/subscriptions/{subId}`.
 */
export interface SubscriptionDoc {
  /** Subscription plan tier. */
  plan: 'free' | 'pro';
  /** Billing cycle. */
  cycle: 'monthly' | 'yearly';
  /** Subscription lifecycle status. */
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
  /** Whether auto-renewal is enabled. */
  autoRenew: boolean;
  /** Last updated timestamp. */
  updatedAt: unknown;
}

/**
 * Document schema for `users/{uid}/autopilot_rules/{ruleId}`.
 */
export interface AutoPilotRuleDoc {
  /** Rule identifier. */
  id: string;
  /** Domain category. */
  category: 'Battery' | 'Memory' | 'Apps' | 'Storage';
  /** Rule title. */
  name: string;
  /** Trigger condition description. */
  trigger: string;
  /** Whether rule is active. */
  enabled: boolean;
  /** Last updated timestamp. */
  updatedAt: unknown;
}

/**
 * Document schema for `users/{uid}/optimization_logs/{logId}`.
 */
export interface OptimizationLogDoc {
  /** Optional Firestore document ID when read back. */
  id?: string;
  /** Whether action was triggered automatically or manually. */
  kind: 'automated' | 'manual';
  /** Action label (e.g., "Purge Memory Targets"). */
  actionTaken: string;
  /** Target description. */
  target: string;
  /** Reclaimed bytes (>= 0). */
  freedBytes: number;
  /** Action timestamp. */
  timestamp: unknown;
}
