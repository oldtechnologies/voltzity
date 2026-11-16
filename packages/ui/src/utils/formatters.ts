/**
 * @file formatters.ts
 * Shared formatting utilities enforcing consistent numerical precision and byte representations.
 */

/** One Kilobyte in binary bytes (1024). */
export const ONE_KB: number = 1024;

/** One Megabyte in binary bytes (1024 * 1024). */
export const ONE_MB: number = 1024 * 1024;

/** One Gigabyte in binary bytes (1024 * 1024 * 1024). */
export const ONE_GB: number = 1024 * 1024 * 1024;

/**
 * Formats a raw byte count into a strictly standardized human-readable string.
 *
 * Requirements:
 * - When value is >= 1 GB, formats as `${X.X} GB`.
 * - When value is < 1 GB, formats as `${X.X} MB`.
 * - Always uses single-decimal precision (`0.0`).
 *
 * @param bytes - Total number of bytes.
 * @returns Standardized string representation (e.g., "14.3 GB", "800.0 MB").
 */
export function formatBytes(bytes: number): string {
  if (isNaN(bytes) || bytes <= 0) {
    return '0.0 MB';
  }

  if (bytes >= ONE_GB) {
    const gb: number = bytes / ONE_GB;
    return `${gb.toFixed(1)} GB`;
  }

  const mb: number = bytes / ONE_MB;
  return `${mb.toFixed(1)} MB`;
}

/**
 * Formats megabytes into standard single-decimal representation (`0.0 MB` or `0.0 GB`).
 *
 * @param mb - Total number of megabytes.
 * @returns Standardized string representation.
 */
export function formatMegabytes(mb: number): string {
  return formatBytes(mb * ONE_MB);
}

/**
 * Formats network throughput speed into standard representation (`MB/s` or `KB/s`).
 *
 * Requirements:
 * - When value is >= 1 MB/s, formats as `${X}MB/s`.
 * - When value is < 1 MB/s, converts and formats as `${X}KB/s`.
 *
 * @param bytesPerSec - Throughput in raw bytes per second.
 * @returns Formatted speed string (e.g. "30MB/s", "14MB/s", "850KB/s").
 */
export function formatNetworkSpeed(bytesPerSec: number): string {
  if (isNaN(bytesPerSec) || bytesPerSec <= 0) {
    return '0KB/s';
  }

  if (bytesPerSec >= ONE_MB) {
    const mb: number = bytesPerSec / ONE_MB;
    const formatted: string = mb % 1 === 0 || mb >= 10 ? `${Math.round(mb)}` : mb.toFixed(1);
    return `${formatted}MB/s`;
  }

  const kb: number = Math.max(1, Math.round(bytesPerSec / ONE_KB));
  return `${kb}KB/s`;
}

/**
 * Formats a network transfer speed supplied in megabytes per second (MB/s).
 *
 * @param mbPerSec - Throughput in megabytes per second.
 * @returns Formatted speed string (e.g. "30MB/s", "14MB/s", "850KB/s").
 */
export function formatSpeedFromMbps(mbPerSec: number): string {
  return formatNetworkSpeed(mbPerSec * ONE_MB);
}
