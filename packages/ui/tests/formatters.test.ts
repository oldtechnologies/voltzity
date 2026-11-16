import { describe, it, expect } from 'vitest';
import {
  formatBytes,
  formatMegabytes,
  formatNetworkSpeed,
  formatSpeedFromMbps,
  ONE_KB,
  ONE_MB,
  ONE_GB,
} from '../src/utils/formatters';

describe('formatBytes utility', () => {
  it('formats zero or invalid bytes as 0.0 MB', () => {
    expect(formatBytes(0)).toBe('0.0 MB');
    expect(formatBytes(-100)).toBe('0.0 MB');
    expect(formatBytes(NaN)).toBe('0.0 MB');
  });

  it('formats values under 1 GB in MB with 0.0 decimal precision', () => {
    expect(formatBytes(800 * ONE_MB)).toBe('800.0 MB');
    expect(formatBytes(60 * ONE_MB)).toBe('60.0 MB');
    expect(formatBytes(12.34 * ONE_MB)).toBe('12.3 MB');
  });

  it('formats values equal to or above 1 GB in GB with 0.0 decimal precision', () => {
    expect(formatBytes(1 * ONE_GB)).toBe('1.0 GB');
    expect(formatBytes(14.3 * ONE_GB)).toBe('14.3 GB');
    expect(formatBytes(4.5 * ONE_GB)).toBe('4.5 GB');
  });

  it('formats megabytes correctly via formatMegabytes', () => {
    expect(formatMegabytes(500)).toBe('500.0 MB');
    expect(formatMegabytes(2048)).toBe('2.0 GB');
  });
});

describe('formatNetworkSpeed utility', () => {
  it('formats speeds < 1 MB/s as KB/s', () => {
    expect(formatNetworkSpeed(0)).toBe('0KB/s');
    expect(formatNetworkSpeed(500 * ONE_KB)).toBe('500KB/s');
    expect(formatNetworkSpeed(850 * ONE_KB)).toBe('850KB/s');
    expect(formatNetworkSpeed(1023 * ONE_KB)).toBe('1023KB/s');
  });

  it('formats speeds >= 1 MB/s as MB/s', () => {
    expect(formatNetworkSpeed(1 * ONE_MB)).toBe('1MB/s');
    expect(formatNetworkSpeed(14 * ONE_MB)).toBe('14MB/s');
    expect(formatNetworkSpeed(30 * ONE_MB)).toBe('30MB/s');
    expect(formatNetworkSpeed(114.8 * ONE_MB)).toBe('115MB/s');
  });

  it('formats speed values from Mbps inputs', () => {
    expect(formatSpeedFromMbps(30)).toBe('30MB/s');
    expect(formatSpeedFromMbps(14)).toBe('14MB/s');
    expect(formatSpeedFromMbps(1)).toBe('1MB/s');
    expect(formatSpeedFromMbps(0.85)).toBe('870KB/s');
  });
});
