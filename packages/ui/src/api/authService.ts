import { apiRequest, getSessionToken, setSessionToken } from './apiClient';
import { TauriOAuthTransport, type OAuthProviderName, type OAuthTransport } from './oauthTransport';
import { CloudflareUserRepository, normalizeHandle } from './userRepository';
import { validateEmailAddress } from '../auth/emailValidation';
import { Logger } from '../utils/logger';
import type { SignUpResult, UserProfileDoc } from './types';

type AuthListener = (profile: UserProfileDoc | null) => void;
const authListeners = new Set<AuthListener>();

function emitAuthState(profile: UserProfileDoc | null): void {
  authListeners.forEach((cb) => {
    try {
      cb(profile);
    } catch (err) {
      Logger.warn('VoltzityAuth', `Auth listener error: ${String(err)}`);
    }
  });
}

function mapBetterAuthUser(
  raw: Record<string, unknown>,
  fallbackProvider: 'password' | 'google' | 'facebook' = 'password'
): UserProfileDoc {
  const email = String(raw.email || '');
  const username = String(raw.username || normalizeHandle(email.split('@')[0] || 'user'));
  const provider =
    raw.provider === 'google' || raw.provider === 'facebook' || raw.provider === 'password'
      ? raw.provider
      : fallbackProvider;
  const role =
    raw.role === 'pro' || raw.role === 'developer' || raw.role === 'admin' ? raw.role : 'free';
  return {
    uid: String(raw.uid || raw.id || ''),
    username,
    name: String(raw.name || username),
    email,
    provider,
    linkedProviders: Array.isArray(raw.linkedProviders)
      ? (raw.linkedProviders as UserProfileDoc['linkedProviders'])
      : [provider],
    hasChangedUsername: Boolean(raw.hasChangedUsername),
    emailVerified: Boolean(raw.emailVerified),
    role,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

/**
 * Coordinates Voltzity authentication (Better Auth on Cloudflare Workers + D1)
 * with Brevo 6-digit OTP verification ONLY for custom email sign-ups.
 */
export class VoltzityAuthService {
  private readonly repo: CloudflareUserRepository;
  private readonly oauthTransport: OAuthTransport;
  private lastEmail: string = '';

  constructor(
    repo: CloudflareUserRepository = new CloudflareUserRepository(),
    oauthTransport: OAuthTransport = new TauriOAuthTransport()
  ) {
    this.repo = repo;
    this.oauthTransport = oauthTransport;
  }

  async signUpWithEmail(
    email: string,
    password: string,
    name: string,
    username: string
  ): Promise<SignUpResult> {
    const cleanEmail = email.trim().toLowerCase();
    const emailCheck = validateEmailAddress(cleanEmail);
    if (!emailCheck.valid) {
      throw new Error(emailCheck.error || 'Please enter a valid email address.');
    }

    const res = await apiRequest<{
      token?: string;
      user: Record<string, unknown>;
    }>('/api/auth/sign-up/email', {
      method: 'POST',
      auth: false,
      body: {
        email: cleanEmail,
        password,
        name: name.trim(),
        username: username.trim().toLowerCase(),
      },
    });

    if (res.token) setSessionToken(res.token);
    this.lastEmail = cleanEmail;
    const mapped = mapBetterAuthUser(res.user, 'password');
    emitAuthState(mapped);
    Logger.info('VoltzityAuth', `Signed up email user uid=${mapped.uid}`);
    return {
      ...mapped,
      otpSent: true,
    };
  }

  async verifyEmailOtp(code: string, emailOverride?: string): Promise<UserProfileDoc> {
    const clean = code.trim();
    if (!/^\d{6}$/.test(clean)) {
      throw new Error('Please enter the 6-digit verification code.');
    }

    const email = (emailOverride || this.lastEmail || (await this.repo.getUserProfile())?.email || '').trim().toLowerCase();
    if (!email) {
      throw new Error('Email address is required to verify OTP.');
    }

    const res = await apiRequest<{ user?: Record<string, unknown> }>(
      '/api/auth/email-otp/verify-email',
      {
        method: 'POST',
        body: { email, otp: clean },
      }
    );

    const fresh = (await this.repo.getUserProfile()) || (res.user ? mapBetterAuthUser(res.user) : null);
    if (!fresh) {
      throw new Error('Could not load verified profile.');
    }
    emitAuthState(fresh);
    return fresh;
  }

  async resendEmailOtp(emailOverride?: string): Promise<{ otpSent: boolean; alreadyVerified?: boolean }> {
    const email = (emailOverride || this.lastEmail || (await this.repo.getUserProfile())?.email || '').trim().toLowerCase();
    if (!email) {
      throw new Error('Email address is required to resend OTP.');
    }

    await apiRequest('/api/auth/email-otp/send-verification-otp', {
      method: 'POST',
      body: { email, type: 'email-verification' },
    });
    return { otpSent: true };
  }

  async signInWithEmail(emailOrUsername: string, password: string): Promise<UserProfileDoc> {
    const identifier = emailOrUsername.trim().toLowerCase();
    const isEmail = identifier.includes('@');
    const endpoint = isEmail ? '/api/auth/sign-in/email' : '/api/auth/sign-in/username';
    const body = isEmail ? { email: identifier, password } : { username: identifier, password };

    const res = await apiRequest<{ token?: string; user: Record<string, unknown> }>(endpoint, {
      method: 'POST',
      auth: false,
      body,
    });

    if (res.token) setSessionToken(res.token);
    const mapped = mapBetterAuthUser(res.user, 'password');
    this.lastEmail = mapped.email;
    emitAuthState(mapped);
    Logger.info('VoltzityAuth', `Signed in user uid=${mapped.uid}`);
    return mapped;
  }

  async signInWithGoogle(): Promise<UserProfileDoc> {
    return this.authenticateOAuth('google');
  }

  async signInWithFacebook(): Promise<UserProfileDoc> {
    return this.authenticateOAuth('facebook');
  }

  async linkProvider(provider: OAuthProviderName): Promise<UserProfileDoc> {
    if (!getSessionToken()) {
      throw new Error('You must be signed in to link a login provider.');
    }
    if (!this.oauthTransport.isNative()) {
      throw new Error('Social linking requires the desktop or mobile app.');
    }
    const tokens = await this.oauthTransport.authenticate(provider);
    const res = await apiRequest<{ user: UserProfileDoc }>('/api/auth/oauth/link', {
      method: 'POST',
      body: {
        provider,
        idToken: tokens.idToken,
        accessToken: tokens.accessToken,
      },
    });
    emitAuthState(res.user);
    return res.user;
  }

  async updateProfileDetails(
    _uid: string,
    updates: { name?: string; username?: string }
  ): Promise<UserProfileDoc> {
    const updated = await this.repo.updateUserProfileFields(updates);
    emitAuthState(updated);
    return updated;
  }

  async updateUserPassword(newPassword: string, currentPassword?: string): Promise<void> {
    if (newPassword.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    if (!currentPassword) {
      throw new Error('Current password is required to change your password.');
    }
    await apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: { newPassword, currentPassword },
    });
  }

  subscribeToAuthState(onChange: AuthListener): () => void {
    authListeners.add(onChange);

    if (getSessionToken()) {
      void this.repo.getUserProfile().then((profile) => {
        if (!profile) {
          setSessionToken(null);
        }
        onChange(profile);
      });
    } else {
      onChange(null);
    }

    return () => {
      authListeners.delete(onChange);
    };
  }

  async signOut(): Promise<void> {
    try {
      if (getSessionToken()) {
        await apiRequest('/api/auth/sign-out', { method: 'POST' });
      }
    } catch {
      // Clear local session even if server is unreachable
    }
    setSessionToken(null);
    this.lastEmail = '';
    emitAuthState(null);
    Logger.info('VoltzityAuth', 'Signed out active session');
  }

  private async authenticateOAuth(provider: OAuthProviderName): Promise<UserProfileDoc> {
    if (!this.oauthTransport.isNative()) {
      throw new Error(
        `${provider === 'google' ? 'Google' : 'Facebook'} Sign-In requires the desktop or mobile app.`
      );
    }
    const tokens = await this.oauthTransport.authenticate(provider);
    const res = await apiRequest<{ token: string; user: UserProfileDoc }>('/api/auth/oauth', {
      method: 'POST',
      auth: false,
      body: {
        provider,
        idToken: tokens.idToken,
        accessToken: tokens.accessToken,
      },
    });
    setSessionToken(res.token);
    emitAuthState(res.user);
    Logger.info('VoltzityAuth', `Signed in ${provider} user uid=${res.user.uid}`);
    return res.user;
  }
}
