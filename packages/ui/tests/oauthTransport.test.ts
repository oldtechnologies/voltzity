import { describe, it, expect } from 'vitest';
import { generatePkcePair, TauriOAuthTransport } from '../src/firebase/oauthTransport';

describe('OAuthTransport & PKCE', () => {
  it('generates distinct URL-safe PKCE verifier and S256 challenge', async () => {
    const pair1 = await generatePkcePair();
    const pair2 = await generatePkcePair();

    expect(pair1.verifier.length).toBeGreaterThanOrEqual(43);
    expect(pair1.challenge.length).toBeGreaterThanOrEqual(43);
    expect(pair1.verifier).not.toContain('=');
    expect(pair1.challenge).not.toContain('=');
    expect(pair1.verifier).not.toBe(pair2.verifier);
  });

  it('reports actionable config error when Google/Facebook OAuth client IDs are missing', async () => {
    const transport = new TauriOAuthTransport();
    await expect(transport.authenticate('google')).rejects.toThrow(
      /VITE_GOOGLE_DESKTOP_CLIENT_ID|Tauri runtime IPC/
    );
    await expect(transport.authenticate('facebook')).rejects.toThrow(
      /VITE_FACEBOOK_APP_ID|Tauri runtime IPC/
    );
  });
});
