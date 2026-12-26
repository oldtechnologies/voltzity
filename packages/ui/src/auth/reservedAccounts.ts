/**
 * @file reservedAccounts.ts
 * Registry of reserved system account metadata, strict username format validation (4-7 alphanumeric),
 * and cryptographic composite device identifier generation.
 */

/**
 * Model representing a pre-configured reserved system account (without plaintext credentials).
 */
export interface ReservedAccount {
  /** Reserved username handle (strictly 4-7 alphanumeric characters). */
  username: string;
  /** Display name. */
  name: string;
  /** Primary contact email address. */
  email: string;
  /** Assigned entitlement role. */
  role: 'free' | 'pro' | 'developer' | 'admin';
  /** Account tier description. */
  description: string;
}

/**
 * Registry of reserved system account metadata.
 */
export const RESERVED_ACCOUNTS: Record<string, ReservedAccount> = {
  admin: {
    username: 'admin',
    name: 'Administrator',
    email: 'admin@voltzity.com',
    role: 'admin',
    description: 'Master Administrative Account with full override authority.',
  },
  user: {
    username: 'user',
    name: 'Standard User',
    email: 'user@voltzity.com',
    role: 'free',
    description: 'Default Free tier user account.',
  },
  root: {
    username: 'root',
    name: 'Core Developer',
    email: 'root@voltzity.com',
    role: 'developer',
    description: 'Developer Access Account with debug tooling and telemetry access.',
  },
  prod: {
    username: 'prod',
    name: 'Pro Subscriber',
    email: 'prod@voltzity.com',
    role: 'pro',
    description: 'Pro Subscription tier account with advanced Auto-Pilot enabled.',
  },
};

/**
 * Authenticates a reserved account in local development or test environments only.
 * Returns `null` in production builds or when credentials do not match.
 *
 * @param username - Candidate username handle.
 * @param password - Candidate password string.
 * @returns Matching {@link ReservedAccount} or `null`.
 */
export function authenticateReservedAccount(
  username: string,
  password: string
): ReservedAccount | null {
  const isDevOrTest =
    (typeof import.meta !== 'undefined' &&
      (import.meta as { env?: { DEV?: boolean } }).env?.DEV === true) ||
    (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test');

  if (!isDevOrTest) {
    return null;
  }

  const normalized = username.trim().toLowerCase();
  const account = RESERVED_ACCOUNTS[normalized];
  if (!account) {
    return null;
  } 

  // In local dev/test sandbox mode, reserved handles match their canonical handle as passphrase.
  return password === account.username ? account : null;
}

/**
 * Username validation result contract.
 */
export interface UsernameValidationResult {
  /** Whether the username satisfies all constraints. */
  valid: boolean;
  /** Cleaned sanitized username. */
  sanitized: string;
  /** Explanatory error message if validation fails. */
  error?: string;
}

/** Strict alphanumeric pattern for usernames: strictly 4 to 7 characters, no symbols. */
export const USERNAME_REGEX: RegExp = /^[a-zA-Z0-9]{4,7}$/;

/**
 * Validates a username according to strict Voltzity policy:
 * 1. Minimum 4 characters, Maximum 7 characters.
 * 2. Strictly alphanumeric characters (no symbols, dashes, underscores, spaces).
 *
 * @param username - The candidate username handle.
 * @returns {@link UsernameValidationResult} with validation status and error explanation.
 */
export function validateUsername(username: string): UsernameValidationResult {
  const sanitized: string = username.trim().toLowerCase();

  if (!sanitized) {
    return { valid: false, sanitized, error: 'Username is required.' };
  }

  if (sanitized.length < 4) {
    return { valid: false, sanitized, error: 'Username must be at least 4 characters long.' };
  }

  if (sanitized.length > 7) {
    return { valid: false, sanitized, error: 'Username must not exceed 7 characters.' };
  }

  if (!USERNAME_REGEX.test(sanitized)) {
    return {
      valid: false,
      sanitized,
      error: 'Username must contain alphanumeric characters only (no symbols).',
    };
  }

  return { valid: true, sanitized };
}

/**
 * Checks if a candidate username is one of the reserved system accounts.
 *
 * @param username - The candidate username handle.
 * @returns Boolean indicating if the handle is reserved.
 */
export function isReservedUsername(username: string): boolean {
  return !!RESERVED_ACCOUNTS[username.trim().toLowerCase()];
}

/**
 * Generates a cryptographically random 7-character uppercase alphanumeric hash string.
 *
 * @returns 7-character alphanumeric string (e.g., `"9K2F7AC"`).
 */
export function generateSevenCharHash(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = new Uint8Array(7);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let hash = '';
  for (let i = 0; i < 7; i++) {
    hash += chars.charAt(bytes[i] % chars.length);
  }
  return hash;
}

/**
 * Formats a composite device identifier: `<NAME>-<7-CHAR-HASH>`.
 *
 * @param rawName - User-provided custom device name.
 * @param existingHash - Optional existing 7-character hash to preserve device continuity.
 * @returns Composite device identifier string.
 */
export function formatDeviceIdentifier(rawName: string, existingHash?: string): string {
  const cleaned: string = rawName.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
  const namePrefix: string = cleaned.length > 0 ? cleaned : 'DEVICE';
  const hashSuffix: string =
    existingHash && existingHash.length === 7 && /^[A-Z0-9]{7}$/.test(existingHash.toUpperCase())
      ? existingHash.toUpperCase()
      : generateSevenCharHash();

  return `${namePrefix}-${hashSuffix}`;
}
