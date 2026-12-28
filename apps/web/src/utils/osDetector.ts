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
 * Detects visitor's OS and CPU architecture from user-agent, platform, and optional architecture hint.
 *
 * @param userAgent - User agent string (defaults to navigator.userAgent).
 * @param platform - Platform string (defaults to navigator.platform).
 * @param archHint - Optional high-entropy architecture hint (e.g. 'arm', 'arm64', 'x86', 'x64').
 * @returns Populated [`OsDownloadInfo`].
 */
export function detectOs(
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  platform: string = typeof navigator !== 'undefined' ? navigator.platform || '' : '',
  archHint: string = ''
): OsDownloadInfo {
  const ua = userAgent.toLowerCase();
  const plat = platform.toLowerCase();
  const hint = archHint.toLowerCase();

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
      downloadUrl: 'https://github.com/oldtechnologies/voltzity/releases/latest',
    };
  }

  // macOS: browsers freeze UA to "Intel Mac OS X" even on Apple Silicon; default to Apple Silicon unless x86/x64 is confirmed
  if (plat.includes('mac') || ua.includes('macintosh') || ua.includes('mac os')) {
    const isConfirmedIntel = hint === 'x86' || hint === 'x64';

    if (!isConfirmedIntel) {
      return {
        os: 'macOS',
        arch: 'arm64',
        label: 'Download for macOS (Apple Silicon)',
        fileName: 'Voltzity_0.0.1_aarch64.dmg',
        downloadUrl:
          'https://github.com/oldtechnologies/voltzity/releases/latest/download/Voltzity_0.0.1_aarch64.dmg',
      };
    }

    return {
      os: 'macOS',
      arch: 'x64',
      label: 'Download for macOS (Intel)',
      fileName: 'Voltzity_0.0.1_x64.dmg',
      downloadUrl:
        'https://github.com/oldtechnologies/voltzity/releases/latest/download/Voltzity_0.0.1_x64.dmg',
    };
  }

  // Windows
  if (plat.includes('win') || ua.includes('windows')) {
    const isArm = ua.includes('arm') || ua.includes('arm64');
    return {
      os: 'Windows',
      arch: isArm ? 'arm64' : 'x64',
      label: 'Download for Windows',
      fileName: 'Voltzity_0.0.1_x64-setup.exe',
      downloadUrl:
        'https://github.com/oldtechnologies/voltzity/releases/latest/download/Voltzity_0.0.1_x64-setup.exe',
    };
  }

  // Linux
  if (plat.includes('linux') || ua.includes('linux') || ua.includes('x11')) {
    return {
      os: 'Linux',
      arch: 'x64',
      label: 'Download for Linux (.AppImage)',
      fileName: 'Voltzity_0.0.1_amd64.AppImage',
      downloadUrl:
        'https://github.com/oldtechnologies/voltzity/releases/latest/download/Voltzity_0.0.1_amd64.AppImage',
    };
  }

  // Fallback default
  return {
    os: 'Unknown',
    arch: 'x64',
    label: 'Download Voltzity',
    fileName: 'Voltzity_0.0.1_aarch64.dmg',
    downloadUrl: 'https://github.com/oldtechnologies/voltzity/releases/latest',
  };
}

/**
 * Resolves OS and CPU architecture asynchronously using Client Hints (`userAgentData`)
 * and WebGL GPU renderer when available, falling back to `detectOs()`.
 *
 * @returns Populated [`OsDownloadInfo`].
 */
export async function detectOsAsync(): Promise<OsDownloadInfo> {
  if (typeof navigator === 'undefined') {
    return detectOs();
  }

  let archHint = '';

  // 1. Chromium Client Hints (accurately distinguishes Apple Silicon 'arm' vs Intel 'x86')
  const navWithUaData = navigator as Navigator & {
    userAgentData?: {
      getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string }>;
    };
  };
  if (navWithUaData.userAgentData?.getHighEntropyValues) {
    try {
      const hints = await navWithUaData.userAgentData.getHighEntropyValues(['architecture']);
      if (hints.architecture) {
        archHint = hints.architecture;
      }
    } catch {
      // Ignore permission/sandbox denial
    }
  }

  // 2. WebGL renderer fallback (distinguishes Apple M-series GPU vs Intel GPU in Safari/Firefox)
  if (!archHint && typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
      const debugInfo = gl?.getExtension('WEBGL_debug_renderer_info');
      const renderer = debugInfo
        ? String(gl?.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '').toLowerCase()
        : '';
      if (renderer.includes('apple')) {
        archHint = 'arm64';
      } else if (renderer.includes('intel')) {
        archHint = 'x86';
      }
    } catch {
      // Ignore WebGL unavailable
    }
  }

  return detectOs(navigator.userAgent, navigator.platform || '', archHint);
}
