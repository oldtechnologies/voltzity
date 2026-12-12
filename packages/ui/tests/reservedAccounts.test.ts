import { describe, it, expect } from 'vitest';
import {
  RESERVED_ACCOUNTS,
  authenticateReservedAccount,
  validateUsername,
  generateSevenCharHash,
  formatDeviceIdentifier,
  isReservedUsername,
} from '../src/auth/reservedAccounts';

describe('Reserved Accounts & Policy Validation', () => {
  it('contains the exact 4 reserved accounts with matching roles and dev authentication', () => {
    expect(RESERVED_ACCOUNTS.admin.role).toBe('admin');
    expect(RESERVED_ACCOUNTS.user.role).toBe('free');
    expect(RESERVED_ACCOUNTS.root.role).toBe('developer');
    expect(RESERVED_ACCOUNTS.prod.role).toBe('pro');

    expect(authenticateReservedAccount('admin', 'admin')?.role).toBe('admin');
    expect(authenticateReservedAccount('user', 'user')?.role).toBe('free');
    expect(authenticateReservedAccount('root', 'root')?.role).toBe('developer');
    expect(authenticateReservedAccount('prod', 'prod')?.role).toBe('pro');
    expect(authenticateReservedAccount('admin', 'wrong')).toBeNull();
  });

  it('validates username lengths strictly between 4 and 7 characters', () => {
    // Valid 4-7 characters
    expect(validateUsername('admin').valid).toBe(true);
    expect(validateUsername('user').valid).toBe(true);
    expect(validateUsername('root').valid).toBe(true);
    expect(validateUsername('prod').valid).toBe(true);
    expect(validateUsername('pixel8').valid).toBe(true);
    expect(validateUsername('maximus').valid).toBe(true); // 7 chars

    // Invalid < 4 characters
    const tooShort = validateUsername('bob');
    expect(tooShort.valid).toBe(false);
    expect(tooShort.error).toContain('at least 4');

    // Invalid > 7 characters
    const tooLong = validateUsername('developer');
    expect(tooLong.valid).toBe(false);
    expect(tooLong.error).toContain('not exceed 7');
  });

  it('strictly rejects any symbols, spaces, hyphens, and underscores', () => {
    expect(validateUsername('usr_1').valid).toBe(false);
    expect(validateUsername('ro-ot').valid).toBe(false);
    expect(validateUsername('adm!n').valid).toBe(false);
    expect(validateUsername('u ser').valid).toBe(false);
    expect(validateUsername('p.rod').valid).toBe(false);
  });

  it('generates a 7-character alphanumeric hash', () => {
    const hash = generateSevenCharHash();
    expect(hash.length).toBe(7);
    expect(/^[A-Z0-9]{7}$/.test(hash)).toBe(true);
  });

  it('formats composite device identifier as <NAME>-<7-CHAR-HASH>', () => {
    const id = formatDeviceIdentifier('PIXEL8');
    expect(id).toMatch(/^PIXEL8-[A-Z0-9]{7}$/);

    const custom = formatDeviceIdentifier('my!phone$12', 'ABC1234');
    expect(custom).toBe('MYPHONE-ABC1234'); // sanitized to max 7 alphanumeric

    const fallback = formatDeviceIdentifier('', 'XYZ9876');
    expect(fallback).toBe('DEVICE-XYZ9876');
  });

  it('correctly identifies reserved system usernames', () => {
    expect(isReservedUsername('admin')).toBe(true);
    expect(isReservedUsername('user')).toBe(true);
    expect(isReservedUsername('root')).toBe(true);
    expect(isReservedUsername('prod')).toBe(true);
    expect(isReservedUsername('ADMIN')).toBe(true);
    expect(isReservedUsername('Root')).toBe(true);
    expect(isReservedUsername('guest')).toBe(false);
    expect(isReservedUsername('randomuser')).toBe(false);
  });
});
