import { describe, it, expect } from 'vitest';
import { isRoleSandboxVisible } from '@voltzity/ui';

describe('Role Switch Sandbox Gating Policy for Mobile & Desktop', () => {
  it('strictly blocks unauthenticated guest users from viewing role switch sandbox', () => {
    // Guest user session
    const isVisibleForGuest = isRoleSandboxVisible({
      isGuest: true,
      baseRole: 'free',
      hasChangeCallback: true,
    });
    expect(isVisibleForGuest).toBe(false);

    // Guest user with spoofed baseRole
    const isVisibleForSpoofedGuest = isRoleSandboxVisible({
      isGuest: true,
      baseRole: 'admin',
      hasChangeCallback: true,
    });
    expect(isVisibleForSpoofedGuest).toBe(false);
  });

  it('strictly blocks authenticated free and pro users from viewing role switch sandbox', () => {
    // Signed-in free user
    const isVisibleForFree = isRoleSandboxVisible({
      isGuest: false,
      baseRole: 'free',
      hasChangeCallback: true,
    });
    expect(isVisibleForFree).toBe(false);

    // Signed-in pro user
    const isVisibleForPro = isRoleSandboxVisible({
      isGuest: false,
      baseRole: 'pro',
      hasChangeCallback: true,
    });
    expect(isVisibleForPro).toBe(false);
  });

  it('exposes role switch sandbox strictly to authenticated developer or admin accounts', () => {
    // Developer account
    expect(
      isRoleSandboxVisible({
        isGuest: false,
        baseRole: 'developer',
        hasChangeCallback: true,
      })
    ).toBe(true);

    // Admin account
    expect(
      isRoleSandboxVisible({
        isGuest: false,
        baseRole: 'admin',
        hasChangeCallback: true,
      })
    ).toBe(true);
  });

  it('hides sandbox when role change callback is omitted or disabled', () => {
    expect(
      isRoleSandboxVisible({
        isGuest: false,
        baseRole: 'admin',
        hasChangeCallback: false,
      })
    ).toBe(false);
  });
});
