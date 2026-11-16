/**
 * Detected operating system family.
 */
export type OperatingSystem = 'macOS' | 'Windows' | 'Linux' | 'iOS' | 'Android' | 'Unknown';

/**
 * Detected CPU architecture.
 */
export type Architecture = 'arm64' | 'x64' | 'unknown';

/**
 * Result bundle for smart OS download detection.
 */
export interface OsDownloadInfo {
  /** Operating system name. */
  os: OperatingSystem;
  /** CPU architecture. */
  arch: Architecture;
  /** User-friendly button label. */
  label: string;
  /** Primary installer file name. */
  fileName: string;
  /** Download URL pointing to GitHub Releases. */
  downloadUrl: string;
}

/**
 * Detects visitor's OS and CPU architecture from user-agent and navigator platform strings.
 *
 * @param userAgent - User agent string (defaults to navigator.userAgent).
 * @param platform - Platform string (defaults to navigator.platform).
 * @returns Populated [`OsDownloadInfo`].
 */
export function detectOs(
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  platform: string = typeof navigator !== 'undefined' ? (navigator as any).platform || '' : ''
): OsDownloadInfo {
  const ua = userAgent.toLowerCase();
  const plat = platform.toLowerCase();

  // Mobile checks first
  if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) {
    return {
      os: 'iOS',
      arch: 'arm64',
      label: 'Download for iOS Companion',
      fileName: 'Voltzity-iOS.ipa',
      downloadUrl: 'https://apps.apple.com/app/voltzity',
    };
  }

  if (ua.includes('android')) {
    return {
      os: 'Android',
      arch: 'arm64',
      label: 'Download for Android Companion',
      fileName: 'voltzity-mobile.apk',
      downloadUrl: 'https://github.com/voltzity/voltzity/releases/latest/download/voltzity-mobile.apk',
    };
  }

  // macOS
  if (plat.includes('mac') || ua.includes('macintosh') || ua.includes('mac os')) {
    // Apple Silicon detection: MacIntel with maxTouchPoints > 1 or explicit arm/apple
    const isArm =
      ua.includes('arm64') ||
      ua.includes('aarch64') ||
      (typeof navigator !== 'undefined' && (navigator as any).maxTouchPoints > 0 && plat === 'macintel');

    if (isArm) {
      return {
        os: 'macOS',
        arch: 'arm64',
        label: 'Download for macOS (Apple Silicon)',
        fileName: 'Voltzity_1.0.0_aarch64.dmg',
        downloadUrl:
          'https://github.com/voltzity/voltzity/releases/latest/download/Voltzity_1.0.0_aarch64.dmg',
      };
    }

    return {
      os: 'macOS',
      arch: 'x64',
      label: 'Download for macOS (Intel)',
      fileName: 'Voltzity_1.0.0_x64.dmg',
      downloadUrl:
        'https://github.com/voltzity/voltzity/releases/latest/download/Voltzity_1.0.0_x64.dmg',
    };
  }

  // Windows
  if (plat.includes('win') || ua.includes('windows')) {
    const isArm = ua.includes('arm') || ua.includes('arm64');
    return {
      os: 'Windows',
      arch: isArm ? 'arm64' : 'x64',
      label: 'Download for Windows 10/11',
      fileName: 'Voltzity_1.0.0_x64-setup.exe',
      downloadUrl:
        'https://github.com/voltzity/voltzity/releases/latest/download/Voltzity_1.0.0_x64-setup.exe',
    };
  }

  // Linux
  if (plat.includes('linux') || ua.includes('linux') || ua.includes('x11')) {
    return {
      os: 'Linux',
      arch: 'x64',
      label: 'Download for Linux (.AppImage)',
      fileName: 'voltzity_1.0.0_amd64.AppImage',
      downloadUrl:
        'https://github.com/voltzity/voltzity/releases/latest/download/voltzity_1.0.0_amd64.AppImage',
    };
  }

  // Fallback default
  return {
    os: 'Unknown',
    arch: 'x64',
    label: 'Download Voltzity',
    fileName: 'Voltzity_1.0.0_universal.dmg',
    downloadUrl: 'https://github.com/voltzity/voltzity/releases/latest',
  };
}
