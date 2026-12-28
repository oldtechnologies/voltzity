/**
 * Server-side validation matching `packages/ui/src/auth/emailValidation.ts` and `reservedAccounts.ts`.
 */

export const DISPOSABLE_EMAIL_DOMAINS = [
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

export const RESERVED_USERNAMES = new Set(['admin', 'user', 'root', 'prod']);

const EMAIL_FORMAT_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9]{4,7}$/;

export function isDisposableEmailDomain(domain) {
  const lower = String(domain || '').trim().toLowerCase();
  if (!lower) return false;
  return DISPOSABLE_EMAIL_DOMAINS.some((d) => lower === d || lower.endsWith(`.${d}`));
}

export function validateEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return { valid: false, error: 'Email address is required.' };
  if (clean.length > 254 || !EMAIL_FORMAT_REGEX.test(clean)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  const domain = clean.split('@')[1] || '';
  if (isDisposableEmailDomain(domain)) {
    return { valid: false, error: 'Temporary or disposable email addresses are not allowed.' };
  }
  return { valid: true, value: clean };
}

export function validateUsername(username) {
  const sanitized = String(username || '').trim().toLowerCase();
  if (!sanitized) return { valid: false, error: 'Username is required.' };
  if (sanitized.length < 4) {
    return { valid: false, error: 'Username must be at least 4 characters long.' };
  }
  if (sanitized.length > 7) {
    return { valid: false, error: 'Username must not exceed 7 characters.' };
  }
  if (!USERNAME_REGEX.test(sanitized)) {
    return {
      valid: false,
      error: 'Username must contain alphanumeric characters only (no symbols).',
    };
  }
  if (RESERVED_USERNAMES.has(sanitized)) {
    return { valid: false, error: 'This username is unavailable. Please choose another.' };
  }
  return { valid: true, value: sanitized };
}

export function validateFullName(name) {
  const clean = String(name || '').trim();
  if (clean.length < 2 || clean.length > 80) {
    return { valid: false, error: 'Full name must be between 2 and 80 characters.' };
  }
  return { valid: true, value: clean };
}

export function validatePassword(password) {
  const value = String(password || '');
  if (value.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters long.' };
  }
  if (value.length > 256) {
    return { valid: false, error: 'Password is too long.' };
  }
  return { valid: true, value };
}

export function normalizeHandle(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (cleaned.length >= 4) return cleaned.slice(0, 20);
  return `${cleaned}user`.slice(0, 20);
}
