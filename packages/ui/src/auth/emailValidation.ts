/**
 * @file emailValidation.ts
 * Email format and disposable/temporary domain validation (matching Sifony's server-side list).
 */

import { isReservedUsername, validateUsername } from './reservedAccounts';

/** Known disposable / temporary email domains blocked at signup. */
export const DISPOSABLE_EMAIL_DOMAINS: readonly string[] = [
  '10minutemail.com',
  '10minutemail.net',
  'dispostable.com',
  'fakeinbox.com',
  'getairmail.com',
  'guerrillamail.biz',
  'guerrillamail.com',
  'guerrillamail.de',
  'guerrillamail.info',
  'guerrillamail.net',
  'guerrillamail.org',
  'maildrop.cc',
  'mailinator.com',
  'mailinator.net',
  'mailnesia.com',
  'mintemail.com',
  'mohmal.com',
  'sharklasers.com',
  'temp-mail.io',
  'temp-mail.org',
  'tempail.com',
  'tempmail.com',
  'tempmail.net',
  'throwawaymail.com',
  'trashmail.com',
  'trashmail.net',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
];

const EMAIL_FORMAT_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/**
 * Returns `true` if the domain (or any parent domain) is a known disposable provider.
 */
export function isDisposableEmailDomain(domain: string): boolean {
  const lower = domain.trim().toLowerCase();
  if (!lower) return false;
  return DISPOSABLE_EMAIL_DOMAINS.some((d) => lower === d || lower.endsWith(`.${d}`));
}

export interface ValidationOutcome {
  valid: boolean;
  error?: string;
}

/**
 * Validates email format, length (RFC 5321), and blocks disposable/temporary domains.
 */
export function validateEmailAddress(email: string): ValidationOutcome {
  const clean = email.trim().toLowerCase();
  if (!clean) {
    return { valid: false, error: 'Email address is required.' };
  }
  if (clean.length > 254 || !EMAIL_FORMAT_REGEX.test(clean)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  const domain = clean.split('@')[1] ?? '';
  if (isDisposableEmailDomain(domain)) {
    return { valid: false, error: 'Temporary or disposable email addresses are not allowed.' };
  }
  return { valid: true };
}

export interface SignUpFormInput {
  fullName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

/**
 * Validates all 5 required Sign-Up fields (Full Name, Username, Email, Password, Confirm Password).
 */
export function validateSignUpFields(input: SignUpFormInput): ValidationOutcome {
  const fullName = input.fullName.trim();
  if (fullName.length < 2 || fullName.length > 80) {
    return { valid: false, error: 'Full name must be between 2 and 80 characters.' };
  }

  const usernameCheck = validateUsername(input.username);
  if (!usernameCheck.valid) {
    return { valid: false, error: usernameCheck.error || 'Invalid username.' };
  }
  if (isReservedUsername(usernameCheck.sanitized)) {
    return { valid: false, error: 'This username is unavailable. Please choose another.' };
  }

  const emailCheck = validateEmailAddress(input.email);
  if (!emailCheck.valid) {
    return emailCheck;
  }

  if (input.password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters long.' };
  }
  if (input.password !== input.confirmPassword) {
    return { valid: false, error: 'Passwords do not match.' };
  }

  return { valid: true };
}
