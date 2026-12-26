import { describe, it, expect } from 'vitest';
import { detectOs } from '../src/utils/osDetector';

describe('osDetector', () => {
  it('detects macOS Apple Silicon (ARM64)', () => {
    // When navigator.maxTouchPoints > 0 or ua has aarch64
    const res = detectOs('Mozilla/5.0 (Macintosh; ARM64 Mac OS X 14_0)', 'MacIntel');
    expect(res.os).toBe('macOS');
    expect(res.arch).toBe('arm64');
    expect(res.fileName).toContain('aarch64.dmg');
  });

  it('defaults macOS frozen UA to Apple Silicon (ARM64) and detects Intel when x86 hinted', () => {
    const ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
    const siliconRes = detectOs(ua, 'MacIntel');
    expect(siliconRes.os).toBe('macOS');
    expect(siliconRes.arch).toBe('arm64');
    expect(siliconRes.fileName).toContain('aarch64.dmg');

    const intelRes = detectOs(ua, 'MacIntel', 'x86');
    expect(intelRes.os).toBe('macOS');
    expect(intelRes.arch).toBe('x64');
    expect(intelRes.fileName).toContain('x64.dmg');
  });

  it('detects Windows 10/11 x64', () => {
    const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
    const res = detectOs(ua, 'Win32');
    expect(res.os).toBe('Windows');
    expect(res.arch).toBe('x64');
    expect(res.fileName).toContain('.exe');
  });

  it('detects Linux x64', () => {
    const ua = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
    const res = detectOs(ua, 'Linux x86_64');
    expect(res.os).toBe('Linux');
    expect(res.arch).toBe('x64');
    expect(res.fileName).toContain('.AppImage');
  });

  it('detects iOS Companion', () => {
    const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
    const res = detectOs(ua, 'iPhone');
    expect(res.os).toBe('iOS');
    expect(res.label).toContain('iOS Companion');
  });

  it('detects Android Companion', () => {
    const ua = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
    const res = detectOs(ua, 'Linux armv8l');
    expect(res.os).toBe('Android');
    expect(res.fileName).toContain('.apk');
  });
});
