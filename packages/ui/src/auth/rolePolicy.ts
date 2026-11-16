/**
 * Role policy evaluation and sandbox entitlement utilities.
 */

/**
 * Entitlement roles recognized across Voltzity applications.
 */
export type UserRole = 'free' | 'pro' | 'developer' | 'admin';

/**
 * Options required to determine whether the developer/admin role switch sandbox is visible.
 */
export interface RoleSandboxVisibilityOptions {
  /** Whether the active session is an unauthenticated guest. */
  isGuest?: boolean;
  /** Permanent/base authenticated role of the user account. */
  baseRole?: UserRole;
  /** Whether a role modification callback function is active. */
  hasChangeCallback?: boolean;
}

/**
 * Determines whether the Developer & Admin Role Switch Sandbox should be exposed.
 * Strictly enforces that unauthenticated guests and standard free/pro tier users
 * cannot see or interact with the role switch sandbox.
 *
 * @param options - Session characteristics and privileges.
 * @returns True only when an authenticated developer or admin has an active handler.
 */
export function isRoleSandboxVisible(options: RoleSandboxVisibilityOptions): boolean {
  // 1. Strict Guest Protection: Guests never have sandbox access
  if (options.isGuest) {
    return false;
  }

  // 2. Privilege Gate: Only verified developers and administrators are eligible
  const isPrivileged: boolean =
    options.baseRole === 'developer' || options.baseRole === 'admin';

  if (!isPrivileged) {
    return false;
  }

  // 3. Callback Requirement: Handler must be provided
  return Boolean(options.hasChangeCallback);
}
