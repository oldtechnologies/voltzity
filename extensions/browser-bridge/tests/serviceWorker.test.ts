import { describe, it, expect, vi } from 'vitest';
import { handleNativeMessage } from '../src/background/serviceWorker';

describe('Browser Bridge ServiceWorker Native Messaging', () => {
  it('rejects malformed or unknown native messages', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(handleNativeMessage(null)).toEqual({ handled: false });
    expect(handleNativeMessage('raw-string')).toEqual({ handled: false });
    expect(handleNativeMessage({ action: 'exec_shell' })).toEqual({ handled: false });
  });

  it('accepts allowlisted ping and discard_tabs actions', () => {
    expect(handleNativeMessage({ action: 'ping' })).toEqual({ handled: true, action: 'ping' });
    expect(handleNativeMessage({ action: 'discard_tabs', idleMinutes: 10 })).toEqual({
      handled: true,
      action: 'discard_tabs',
    });
  });
});
