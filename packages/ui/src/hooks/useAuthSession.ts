import { useCallback, useEffect, useState } from 'react';
import { formatDeviceIdentifier, validateUsername, isReservedUsername } from '../auth/reservedAccounts';
import type { UserRole } from '../auth/rolePolicy';
import { Logger } from '../utils/logger';

/**
 * Shared authenticated user profile contract used across Desktop and Mobile apps.
 */
export interface VoltzUserProfile {
  /** Unique user identifier. */
  id: string;
  /** Strict 4-7 character alphanumeric username handle. */
  username: string;
  /** Display name. */
  name: string;
  /** Contact email address. */
  email: string;
  /** Active entitlement role. */
  role: UserRole;
  /** Authentication provider. */
  provider: 'guest' | 'email' | 'google' | 'github' | 'apple';
  /** Formatted composite device identifier (`<NAME>-<7-CHAR-HASH>`). */
  deviceId: string;
  /** Base device name prefix before hash. */
  deviceName: string;
}

/** Local storage key for persisted user profile. */
export const USER_PROFILE_STORAGE_KEY = 'voltzity_user_profile';

/** Default guest user profile when unauthenticated. */
export const DEFAULT_GUEST_PROFILE: VoltzUserProfile = {
  id: 'guest',
  username: 'guest',
  name: 'Guest User',
  email: '',
  role: 'free',
  provider: 'guest',
  deviceName: 'DEVICE',
  deviceId: formatDeviceIdentifier('DEVICE'),
};

/**
 * Reads and parses the persisted {@link VoltzUserProfile} from `localStorage`.
 *
 * @param defaultDeviceName - Fallback device name prefix (e.g. `'MACBOOK'` or `'MOBILE'`).
 * @returns Hydrated {@link VoltzUserProfile}.
 */
export function loadUserProfile(defaultDeviceName: string = 'DEVICE'): VoltzUserProfile {
  try {
    const raw = localStorage.getItem(USER_PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VoltzUserProfile>;
      if (parsed && typeof parsed.username === 'string' && typeof parsed.role === 'string') {
        const isDev =
          typeof import.meta !== 'undefined' &&
          (import.meta as { env?: { DEV?: boolean } }).env?.DEV === true;
        const safeRole: UserRole =
          isDev && ['free', 'pro', 'developer', 'admin'].includes(parsed.role)
            ? (parsed.role as UserRole)
            : 'free';
        return {
          ...DEFAULT_GUEST_PROFILE,
          ...parsed,
          role: safeRole,
          deviceName: parsed.deviceName || defaultDeviceName,
          deviceId: parsed.deviceId || formatDeviceIdentifier(defaultDeviceName),
        };
      }
    }
  } catch (err) {
    Logger.warn('AuthSession', `Failed to parse stored user profile: ${String(err)}`);
  }

  return {
    ...DEFAULT_GUEST_PROFILE,
    deviceName: defaultDeviceName,
    deviceId: formatDeviceIdentifier(defaultDeviceName),
  };
}

/**
 * Shared React hook managing user profile persistence, role switching, Pro upgrade,
 * username updates, and sign-out across Desktop and Mobile shells.
 *
 * @param defaultDeviceName - Platform default device prefix (`'MACBOOK'` or `'MOBILE'`).
 * @returns Session state and mutation handlers.
 */
export function useAuthSession(defaultDeviceName: string = 'DEVICE') {
  const [user, setUser] = useState<VoltzUserProfile>(() => loadUserProfile(defaultDeviceName));

  useEffect(() => {
    try {
      localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(user));
    } catch (err) {
      Logger.warn('AuthSession', `Failed to persist user profile: ${String(err)}`);
    }
  }, [user]);

  const handleProUpgrade = useCallback(() => {
    setUser((prev) => ({
      ...prev,
      role: prev.role === 'free' ? 'pro' : prev.role,
    }));
  }, []);

  const handleChangeRole = useCallback((role: UserRole) => {
    setUser((prev) => ({ ...prev, role }));
  }, []);

  const handleUpdateUsername = useCallback((newUsername: string): boolean => {
    const validation = validateUsername(newUsername);
    if (!validation.valid || isReservedUsername(validation.sanitized)) {
      return false;
    }
    setUser((prev) => ({ ...prev, username: validation.sanitized }));
    return true;
  }, []);

  const handleSignOut = useCallback(() => {
    setUser({
      ...DEFAULT_GUEST_PROFILE,
      deviceName: defaultDeviceName,
      deviceId: formatDeviceIdentifier(defaultDeviceName),
    });
  }, [defaultDeviceName]);

  return {
    user,
    setUser,
    handleProUpgrade,
    handleChangeRole,
    handleUpdateUsername,
    handleSignOut,
  };
}
