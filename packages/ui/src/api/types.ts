import type { UserRole } from '../auth/rolePolicy';

export type { UserRole };

/**
 * Supported authentication providers.
 */
export type AuthProviderKind = 'password' | 'google' | 'facebook' | 'email';

/**
 * User profile returned by the Voltzity Cloudflare Worker API (`/api/auth/*`).
 */
export interface UserProfileDoc {
  /** Unique user identifier (UUID). */
  uid: string;
  /** Normalized handle (4-20 alphanumeric chars). */
  username: string;
  /** User display name. */
  name: string;
  /** Primary email address. */
  email: string;
  /** Authentication provider used most recently. */
  provider: AuthProviderKind;
  /** All linked authentication providers for this account. */
  linkedProviders?: AuthProviderKind[];
  /** Whether the user has already used their one-time lifetime username edit. */
  hasChangedUsername?: boolean;
  /** Whether the user's email address is verified (always true for OAuth). */
  emailVerified?: boolean;
  /** Entitlement role (defaults to 'free' on signup). */
  role: UserRole;
  /** Creation ISO timestamp. */
  createdAt: string | unknown;
  /** Last update ISO timestamp. */
  updatedAt: string | unknown;
}

/**
 * Result returned from custom email signup (includes OTP delivery status).
 */
export interface SignUpResult extends UserProfileDoc {
  otpSent?: boolean;
  otpWarning?: string;
}

/**
 * Registered device schema.
 */
export interface DeviceDoc {
  deviceId: string;
  name: string;
  os: string;
  arch: string;
  appVersion: string;
  lastSeenAt: string | unknown;
}

/**
 * Subscription summary schema.
 */
export interface SubscriptionDoc {
  plan: 'free' | 'pro';
  cycle: 'monthly' | 'yearly';
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
  autoRenew: boolean;
  updatedAt: string | unknown;
}

/**
 * Auto-Pilot rule schema.
 */
export interface AutoPilotRuleDoc {
  id: string;
  category: 'Battery' | 'Memory' | 'Apps' | 'Storage';
  name: string;
  trigger: string;
  enabled: boolean;
  updatedAt: string | unknown;
}

/**
 * Optimization log entry schema.
 */
export interface OptimizationLogDoc {
  id?: string;
  kind: 'automated' | 'manual';
  actionTaken: string;
  target: string;
  freedBytes: number;
  timestamp: string | unknown;
}
