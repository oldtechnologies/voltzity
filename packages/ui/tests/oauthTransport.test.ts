import { describe, it, expect } from 'vitest';
import { generatePkcePair, isMobileTauriRuntime, isTauriRuntime } from '../src/api/oauthTransport';

describe('oauthTransport helpers', () => {
  it('generates valid PKCE verifier and S256 challenge pair', async () => {
    const pair = await generatePkcePair();
    expect(pair.verifier.length).toBeGreaterThanOrEqual(43);
    expect(pair.challenge.length).toBeGreaterThanOrEqual(43);
    expect(pair.verifier).not.toBe(pair.challenge);
    expect(pair.verifier).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(pair.challenge).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('reports false for Tauri runtime in jsdom web environment', () => {
    expect(isTauriRuntime()).toBe(false);
    expect(isMobileTauriRuntime()).toBe(false);
  });
});
