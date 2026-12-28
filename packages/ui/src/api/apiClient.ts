/**
 * Thin HTTP client for the Voltzity Cloudflare Worker API (Better Auth + D1).
 */

import { getRuntimeEnv } from '../utils/runtimeEnv';

export const SESSION_TOKEN_STORAGE_KEY = 'voltzity_session_token';
const DEFAULT_API_BASE_URL = 'https://voltzity.com';

export function getApiBaseUrl(): string {
  const configured = getRuntimeEnv('VITE_API_BASE_URL').trim();
  return (configured || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
}

export function getSessionToken(): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const token = localStorage.getItem(SESSION_TOKEN_STORAGE_KEY);
    return token && token.trim() ? token.trim() : null;
  } catch {
    return null;
  }
}

export function setSessionToken(token: string | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (token) {
      localStorage.setItem(SESSION_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(SESSION_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/sandbox errors
  }
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  const method = options.method || 'GET';
  const headers: Record<string, string> = {};

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (options.auth !== false) {
    const token = getSessionToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  // Capture Better Auth bearer token header when present
  const setAuthToken = res.headers?.get?.('set-auth-token');
  if (setAuthToken) {
    setSessionToken(setAuthToken);
  }

  const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string } & T;
  if (!res.ok) {
    throw new ApiError(data.error || data.message || `Request failed (${res.status}).`, res.status);
  }
  return data;
}
