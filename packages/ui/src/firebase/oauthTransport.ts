/**
 * @file oauthTransport.ts
 * Cross-platform OAuth 2.0 PKCE transport for Tauri Desktop (loopback) and Mobile (deep-link),
 * avoiding embedded WebViews blocked by Google/Facebook OAuth policies (RFC 8252).
 */

import { Logger } from '../utils/logger';

export type OAuthProviderName = 'google' | 'facebook';

export interface OAuthTokenResult {
  provider: OAuthProviderName;
  idToken?: string;
  accessToken?: string;
}

export interface OAuthTransport {
  isNative(): boolean;
  authenticate(provider: OAuthProviderName): Promise<OAuthTokenResult>;
}

interface TauriInternals {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

/**
 * Returns true when running inside a Tauri WebView (Desktop or Mobile).
 */
export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/**
 * Returns true when running inside a Tauri Mobile shell (Android / iOS).
 */
export function isMobileTauriRuntime(): boolean {
  if (!isTauriRuntime() || typeof navigator === 'undefined') {
    return false;
  }
  return /android|iphone|ipad|ipod/i.test(navigator.userAgent);
}

function getEnvVar(key: string): string {
  if (typeof import.meta !== 'undefined') {
    const env = (import.meta as { env?: Record<string, string> }).env;
    if (env && typeof env[key] === 'string') {
      return env[key].trim();
    }
  }
  return '';
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Generates a cryptographic PKCE code verifier and S256 code challenge.
 */
export async function generatePkcePair(): Promise<{ verifier: string; challenge: string }> {
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  const verifier = base64UrlEncode(randomBytes);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64UrlEncode(new Uint8Array(digest));
  return { verifier, challenge };
}

function getTauriInternals(): TauriInternals {
  const internals = (window as unknown as { __TAURI_INTERNALS__?: TauriInternals }).__TAURI_INTERNALS__;
  if (!internals || typeof internals.invoke !== 'function') {
    throw new Error('Tauri runtime IPC is unavailable.');
  }
  return internals;
}

/**
 * Native Tauri OAuth transport using OS system browser + PKCE.
 * Desktop uses Rust ephemeral `127.0.0.1:<port>` loopback; Mobile uses verified HTTPS App/Universal Link.
 */
export class TauriOAuthTransport implements OAuthTransport {
  isNative(): boolean {
    return isTauriRuntime();
  }

  async authenticate(provider: OAuthProviderName): Promise<OAuthTokenResult> {
    Logger.info('OAuthTransport', `Starting native OAuth PKCE flow for provider=${provider}`);
    const { verifier, challenge } = await generatePkcePair();
    const state = base64UrlEncode(crypto.getRandomValues(new Uint8Array(16)));

    if (isMobileTauriRuntime()) {
      return this.authenticateMobile(provider, verifier, challenge, state);
    }
    return this.authenticateDesktop(provider, verifier, challenge, state);
  }

  private async authenticateDesktop(
    provider: OAuthProviderName,
    verifier: string,
    challenge: string,
    state: string
  ): Promise<OAuthTokenResult> {
    const invoke = getTauriInternals().invoke;

    if (provider === 'google') {
      const clientId = getEnvVar('VITE_GOOGLE_DESKTOP_CLIENT_ID');
      if (!clientId) {
        throw new Error(
          'Google Desktop Sign-In is not configured yet (missing VITE_GOOGLE_DESKTOP_CLIENT_ID).'
        );
      }
      const clientSecret = getEnvVar('VITE_GOOGLE_DESKTOP_CLIENT_SECRET');
      const res = await invoke<{ id_token?: string; access_token?: string }>(
        'oauth_loopback_sign_in',
        {
          provider: 'google',
          authEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
          tokenEndpoint: 'https://oauth2.googleapis.com/token',
          clientId,
          clientSecret: clientSecret || null,
          scope: 'openid email profile',
          codeChallenge: challenge,
          codeVerifier: verifier,
          state,
        }
      );
      return {
        provider: 'google',
        idToken: res.id_token,
        accessToken: res.access_token,
      };
    }

    const fbAppId = getEnvVar('VITE_FACEBOOK_APP_ID');
    if (!fbAppId) {
      throw new Error(
        'Facebook Sign-In is not configured yet (missing VITE_FACEBOOK_APP_ID).'
      );
    }
    const fbSecret = getEnvVar('VITE_FACEBOOK_APP_SECRET');
    const res = await invoke<{ access_token?: string }>('oauth_loopback_sign_in', {
      provider: 'facebook',
      authEndpoint: 'https://www.facebook.com/v20.0/dialog/oauth',
      tokenEndpoint: 'https://graph.facebook.com/v20.0/oauth/access_token',
      clientId: fbAppId,
      clientSecret: fbSecret || null,
      scope: 'email,public_profile',
      codeChallenge: challenge,
      codeVerifier: verifier,
      state,
    });
    return {
      provider: 'facebook',
      accessToken: res.access_token,
    };
  }

  private async authenticateMobile(
    provider: OAuthProviderName,
    verifier: string,
    challenge: string,
    state: string
  ): Promise<OAuthTokenResult> {
    const invoke = getTauriInternals().invoke;
    const redirectUri = 'https://voltzity.firebaseapp.com/auth/callback';

    let authUrl = '';
    let tokenEndpoint = '';
    let clientId = '';

    if (provider === 'google') {
      clientId = getEnvVar('VITE_GOOGLE_MOBILE_CLIENT_ID') || getEnvVar('VITE_GOOGLE_DESKTOP_CLIENT_ID');
      if (!clientId) {
        throw new Error(
          'Google Mobile Sign-In is not configured yet (missing VITE_GOOGLE_MOBILE_CLIENT_ID).'
        );
      }
      tokenEndpoint = 'https://oauth2.googleapis.com/token';
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        code_challenge: challenge,
        code_challenge_method: 'S256',
        state,
        prompt: 'select_account',
      });
      authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    } else {
      clientId = getEnvVar('VITE_FACEBOOK_APP_ID');
      if (!clientId) {
        throw new Error(
          'Facebook Sign-In is not configured yet (missing VITE_FACEBOOK_APP_ID).'
        );
      }
      tokenEndpoint = 'https://graph.facebook.com/v20.0/oauth/access_token';
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'email,public_profile',
        code_challenge: challenge,
        code_challenge_method: 'S256',
        state,
      });
      authUrl = `https://www.facebook.com/v20.0/dialog/oauth?${params.toString()}`;
    }

    const callbackUrl = await this.openMobileBrowserAndWaitCallback(invoke, authUrl);
    const parsed = new URL(callbackUrl);
    const returnedState = parsed.searchParams.get('state');
    const code = parsed.searchParams.get('code');
    const error = parsed.searchParams.get('error');

    if (error) {
      throw new Error(`OAuth sign-in cancelled or failed: ${error}`);
    }
    if (!code || returnedState !== state) {
      throw new Error('Invalid OAuth callback state or missing authorization code.');
    }

    const body = new URLSearchParams({
      client_id: clientId,
      code,
      code_verifier: verifier,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    });

    const tokenRes = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!tokenRes.ok) {
      throw new Error(`OAuth token exchange failed (${tokenRes.status}).`);
    }
    const tokens = (await tokenRes.json()) as { id_token?: string; access_token?: string };
    return {
      provider,
      idToken: tokens.id_token,
      accessToken: tokens.access_token,
    };
  }

  private async openMobileBrowserAndWaitCallback(
    invoke: TauriInternals['invoke'],
    authUrl: string
  ): Promise<string> {
    await invoke('plugin:opener|open_url', { url: authUrl });

    return new Promise<string>((resolve, reject) => {
      let unlistenTauri: (() => void) | undefined;

      const cleanup = () => {
        clearTimeout(timeoutId);
        window.removeEventListener('voltzity-oauth-callback', onCustomCallback as EventListener);
        if (unlistenTauri) unlistenTauri();
      };

      const timeoutId = setTimeout(() => {
        cleanup();
        Logger.warn('OAuthTransport', 'Mobile OAuth sign-in timed out');
        reject(new Error('OAuth sign-in timed out. Please try again.'));
      }, 120_000);

      const handleUrl = (url?: string) => {
        if (url && url.includes('/auth/callback')) {
          cleanup();
          resolve(url);
        }
      };

      const onCustomCallback = (ev: CustomEvent<{ url?: string }>) => {
        handleUrl(ev.detail?.url);
      };

      window.addEventListener('voltzity-oauth-callback', onCustomCallback as EventListener);

      const tauriEvent = (
        window as unknown as {
          __TAURI__?: {
            event?: {
              listen?: (
                event: string,
                cb: (e: { payload?: string }) => void
              ) => Promise<() => void>;
            };
          };
        }
      ).__TAURI__?.event;

      if (tauriEvent?.listen) {
        tauriEvent
          .listen('voltzity-oauth-callback', (event) => handleUrl(event.payload))
          .then((unlisten) => {
            unlistenTauri = unlisten;
          })
          .catch((err) => {
            Logger.warn('OAuthTransport', `Tauri event listener unavailable: ${String(err)}`);
          });
      }
    });
  }
}
