import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { VoltzityAuthService } from '../src/api/authService';
import { SESSION_TOKEN_STORAGE_KEY } from '../src/api/apiClient';
import { CloudflareUserRepository, normalizeHandle } from '../src/api/userRepository';
import type { OAuthTransport } from '../src/api/oauthTransport';
import { validateEmail, validateUsername } from '../../../workers/api/validation.js';

describe('Worker validation', () => {
  it('blocks disposable email domains and reserved usernames', () => {
    expect(validateEmail('user@mailinator.com').valid).toBe(false);
    expect(validateEmail('user@sub.yopmail.com').valid).toBe(false);
    expect(validateEmail('alice@example.com').valid).toBe(true);
    expect(validateUsername('admin').valid).toBe(false);
    expect(validateUsername('alice1').valid).toBe(true);
  });
});

describe('VoltzityAuthService (Better Auth)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    localStorage.clear();
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normalizes handles to lowercase alphanumeric', () => {
    expect(normalizeHandle('Alice.Dev!')).toBe('alicedev');
    expect(normalizeHandle('ab')).toBe('abuser');
  });

  it('signs up via Better Auth /sign-up/email and stores bearer token', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      headers: new Headers({ 'set-auth-token': 'ba_tok_signup' }),
      json: async () => ({
        user: {
          id: 'u1',
          username: 'alice1',
          name: 'Alice Doe',
          email: 'alice@example.com',
          emailVerified: false,
          role: 'free',
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        },
      }),
    });

    const service = new VoltzityAuthService();
    const res = await service.signUpWithEmail('alice@example.com', 'secret123', 'Alice Doe', 'alice1');

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/sign-up/email'),
      expect.objectContaining({ method: 'POST' })
    );
    expect(res.uid).toBe('u1');
    expect(res.otpSent).toBe(true);
    expect(res.emailVerified).toBe(false);
    expect(localStorage.getItem(SESSION_TOKEN_STORAGE_KEY)).toBe('ba_tok_signup');
  });

  it('rejects disposable email before calling Better Auth', async () => {
    const service = new VoltzityAuthService();
    await expect(
      service.signUpWithEmail('temp@yopmail.com', 'secret123', 'Temp User', 'temp1')
    ).rejects.toThrow(/disposable/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('verifies 6-digit OTP via Better Auth /email-otp/verify-email', async () => {
    localStorage.setItem(SESSION_TOKEN_STORAGE_KEY, 'ba_tok_1');
    const service = new VoltzityAuthService();
    await expect(service.verifyEmailOtp('12a', 'alice@example.com')).rejects.toThrow(/6-digit/i);

    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers(),
        json: async () => ({ status: true }),
      })
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers(),
        json: async () => ({
          user: {
            uid: 'u1',
            username: 'alice1',
            name: 'Alice',
            email: 'alice@example.com',
            provider: 'password',
            emailVerified: true,
            role: 'free',
          },
        }),
      });

    const verified = await service.verifyEmailOtp('482910', 'alice@example.com');
    expect(verified.emailVerified).toBe(true);
  });

  it('signs in by username via Better Auth /sign-in/username without OTP', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      headers: new Headers({ 'set-auth-token': 'ba_tok_user' }),
      json: async () => ({
        user: {
          id: 'u1',
          username: 'alice1',
          name: 'Alice',
          email: 'alice@example.com',
          emailVerified: true,
          role: 'free',
        },
      }),
    });

    const service = new VoltzityAuthService();
    const user = await service.signInWithEmail('alice1', 'secret123');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/sign-in/username'),
      expect.objectContaining({ method: 'POST' })
    );
    expect(user.username).toBe('alice1');
  });

  it('signs in via Google OAuth using native transport without OTP', async () => {
    const mockTransport: OAuthTransport = {
      isNative: () => true,
      authenticate: vi.fn().mockResolvedValue({ provider: 'google', idToken: 'google_id_tok' }),
    };

    fetchMock.mockResolvedValueOnce({
      ok: true,
      headers: new Headers(),
      json: async () => ({
        token: 'ba_google_1',
        user: {
          uid: 'u2',
          username: 'bobdev',
          name: 'Bob Dev',
          email: 'bob@example.com',
          provider: 'google',
          emailVerified: true,
          role: 'free',
        },
      }),
    });

    const service = new VoltzityAuthService(new CloudflareUserRepository(), mockTransport);
    const user = await service.signInWithGoogle();
    expect(user.emailVerified).toBe(true);
    expect(user.provider).toBe('google');
    expect(localStorage.getItem(SESSION_TOKEN_STORAGE_KEY)).toBe('ba_google_1');
  });

  it('clears session token on sign out', async () => {
    localStorage.setItem(SESSION_TOKEN_STORAGE_KEY, 'ba_tok_out');
    fetchMock.mockResolvedValueOnce({ ok: true, headers: new Headers(), json: async () => ({}) });
    const service = new VoltzityAuthService();
    await service.signOut();
    expect(localStorage.getItem(SESSION_TOKEN_STORAGE_KEY)).toBeNull();
  });
});
