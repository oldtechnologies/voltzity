/**
 * @file reservedAccounts.ts
 * Registry of reserved system accounts, strict username format validation (4-7 alphanumeric),
 * and composite device identifier generation with 7-character alphanumeric hash suffix.
 */

/**
 * Model representing a pre-configured reserved system account.
 */
export interface ReservedAccount {
  /** Reserved username handle (strictly 4-7 alphanumeric characters) */
  username: string;
  /** Fixed authentication password / credential */
  password: string;
  /** Display name */
  name: string;
  /** Primary contact email address */
  email: string;
  /** Assigned entitlement role */
  role: 'free' | 'pro' | 'developer' | 'admin';
  /** Account tier description */
  description: string;
}

/**
 * Registry of reserved accounts ready for local authentication and Firebase schema import.
 * Rules:
 * - admin / admin -> ADMIN
 * - user / user -> FREE
 * - root / root -> DEVELOPER
 * - prod / prod -> PRO
 */
export const RESERVED_ACCOUNTS: Record<string, ReservedAccount> = {
  admin: {
    username: 'admin',
    password: 'admin',
    name: 'Administrator',
    email: 'admin@voltzity.com',
    role: 'admin',
    description: 'Master Administrative Account with full override authority.',
  },
  user: {
    username: 'user',
    password: 'user',
    name: 'Standard User',
    email: 'user@voltzity.com',
    role: 'free',
    description: 'Default Free tier user account.',
  },
  root: {
    username: 'root',
    password: 'root',
    name: 'Core Developer',
    email: 'root@voltzity.com',
    role: 'developer',
    description: 'Developer Access Account with debug tooling and telemetry access.',
  },
  prod: {
    username: 'prod',
    password: 'prod',
    name: 'Pro Subscriber',
    email: 'prod@voltzity.com',
    role: 'pro',
    description: 'Pro Subscription tier account with advanced Auto-Pilot enabled.',
  },
};

/**
 * Username validation result contract.
 */
export interface UsernameValidationResult {
  /** Whether the username satisfies all constraints */
  valid: boolean;
  /** Cleaned sanitized username */
  sanitized: string;
  /** Explanatory error message if validation fails */
  error?: string;
}

/** Strict alphanumeric pattern for usernames: strictly 4 to 7 characters, no symbols */
export const USERNAME_REGEX: RegExp = /^[a-zA-Z0-9]{4,7}$/;

/** Strict alphanumeric pattern for custom device name prefix: 1 to 7 characters */
export const DEVICE_NAME_REGEX: RegExp = /^[a-zA-Z0-9]{1,7}$/;

/**
 * Validates a username according to strict Voltzity policy:
 * 1. Minimum 4 characters, Maximum 7 characters.
 * 2. Strictly alphanumeric characters (no symbols, dashes, underscores, spaces).
 *
 * @param username - The candidate username handle.
 * @returns UsernameValidationResult with validation status and error explanation.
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
    return { valid: false, sanitized, error: 'Username must contain alphanumeric characters only (no symbols).' };
  }

  return { valid: true, sanitized };
}

/**
 * Checks if a candidate username is one of the reserved system accounts.
 * Reserved accounts are guarded for Firebase migration and prohibited from public sign-in/up.
 *
 * @param username - The candidate username handle.
 * @returns Boolean indicating if the handle is reserved.
 */
export function isReservedUsername(username: string): boolean {
  return !!RESERVED_ACCOUNTS[username.trim().toLowerCase()];
}

/**
 * Generates a random 7-character uppercase alphanumeric hash string.
 *
 * @returns 7-character alphanumeric string (e.g., "9K2F7AC").
 */
export function generateSevenCharHash(): string {
  const chars: string = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let hash: string = '';
  for (let i = 0; i < 7; i++) {
    const randomIndex: number = Math.floor(Math.random() * chars.length);
    hash += chars.charAt(randomIndex);
  }
  return hash;
}

/**
 * Formats a composite device identifier per requirement:
 * A 1-7 letter alphanumeric device name, followed by a hyphen, followed by a 7-character alphanumeric hash.
 * Example: "PIXEL88-9K2F7AC" or "MACBOOK-B4X1M8Q".
 *
 * @param rawName - User-provided custom device name.
 * @param existingHash - Optional existing 7-character hash to preserve device continuity.
 * @returns Composite device identifier string `<NAME>-<7-CHAR-HASH>`.
 */
export function formatDeviceIdentifier(rawName: string, existingHash?: string): string {
  // Sanitize name: remove symbols, take first 7 alphanumeric characters, uppercase
  const cleaned: string = rawName.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
  const namePrefix: string = cleaned.length > 0 ? cleaned : 'DEVICE';
  const hashSuffix: string =
    existingHash && existingHash.length === 7 && /^[A-Z0-9]{7}$/.test(existingHash.toUpperCase())
      ? existingHash.toUpperCase()
      : generateSevenCharHash();

  return `${namePrefix}-${hashSuffix}`;
}
