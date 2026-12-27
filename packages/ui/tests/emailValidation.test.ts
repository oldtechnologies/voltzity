import { describe, it, expect } from 'vitest';
import {
  isDisposableEmailDomain,
  validateEmailAddress,
  validateSignUpFields,
} from '../src/auth/emailValidation';

describe('emailValidation & Sign-Up rules', () => {
  it('blocks disposable email domains and subdomains', () => {
    expect(isDisposableEmailDomain('mailinator.com')).toBe(true);
    expect(isDisposableEmailDomain('sub.yopmail.com')).toBe(true);
    expect(isDisposableEmailDomain('TEMP-MAIL.ORG')).toBe(true);
    expect(isDisposableEmailDomain('gmail.com')).toBe(false);
    expect(isDisposableEmailDomain('voltzity.com')).toBe(false);
  });

  it('rejects malformed and disposable email addresses', () => {
    expect(validateEmailAddress('').valid).toBe(false);
    expect(validateEmailAddress('not-an-email').valid).toBe(false);
    expect(validateEmailAddress('test@yopmail.com').valid).toBe(false);
    expect(validateEmailAddress('user@sub.tempmail.com').valid).toBe(false);
    expect(validateEmailAddress('alice@example.com').valid).toBe(true);
  });

  it('validates all 5 signup fields and password confirmation', () => {
    const base = {
      fullName: 'Alice Example',
      username: 'alice1',
      email: 'alice@example.com',
      password: 'password123',
      confirmPassword: 'password123',
    };
    expect(validateSignUpFields(base).valid).toBe(true);
    expect(validateSignUpFields({ ...base, fullName: 'A' }).valid).toBe(false);
    expect(validateSignUpFields({ ...base, username: 'admin' }).valid).toBe(false);
    expect(validateSignUpFields({ ...base, email: 'bot@mailinator.com' }).valid).toBe(false);
    expect(validateSignUpFields({ ...base, password: '123' }).valid).toBe(false);
    expect(validateSignUpFields({ ...base, confirmPassword: 'different' }).valid).toBe(false);
  });
});
