import { describe, it, expect } from 'vitest';
import { isRoleSandboxVisible } from '../src/auth/rolePolicy';

describe('Role Switch Sandbox Policy (isRoleSandboxVisible)', () => {
  it('blocks guest users from viewing the role switch sandbox', () => {
    // Standard guest session
    expect(
      isRoleSandboxVisible({
        isGuest: true,
        baseRole: 'free',
        hasChangeCallback: true,
      })
    ).toBe(false);

    // Guest with spoofed or elevated role must still be strictly blocked
    expect(
      isRoleSandboxVisible({
        isGuest: true,
        baseRole: 'admin',
        hasChangeCallback: true,
      })
    ).toBe(false);

    expect(
      isRoleSandboxVisible({
        isGuest: true,
        baseRole: 'developer',
        hasChangeCallback: true,
      })
    ).toBe(false);
  });

  it('blocks standard free and pro users from viewing the role switch sandbox', () => {
    expect(
      isRoleSandboxVisible({
        isGuest: false,
        baseRole: 'free',
        hasChangeCallback: true,
      })
    ).toBe(false);

    expect(
      isRoleSandboxVisible({
        isGuest: false,
        baseRole: 'pro',
        hasChangeCallback: true,
      })
    ).toBe(false);
  });

  it('allows authenticated developer and admin users to view the sandbox', () => {
    expect(
      isRoleSandboxVisible({
        isGuest: false,
        baseRole: 'developer',
        hasChangeCallback: true,
      })
    ).toBe(true);

    expect(
      isRoleSandboxVisible({
        isGuest: false,
        baseRole: 'admin',
        hasChangeCallback: true,
      })
    ).toBe(true);
  });

  it('returns false when role change callback is not provided', () => {
    expect(
      isRoleSandboxVisible({
        isGuest: false,
        baseRole: 'admin',
        hasChangeCallback: false,
      })
    ).toBe(false);

    expect(
      isRoleSandboxVisible({
        isGuest: false,
        baseRole: 'developer',
        hasChangeCallback: undefined,
      })
    ).toBe(false);
  });

  it('handles empty or missing options safely', () => {
    expect(isRoleSandboxVisible({})).toBe(false);
  });
});
