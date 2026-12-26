/**
 * Domain types and default permission metadata for Desktop AppsView.
 */

/** Display model for active application process groups. */
export interface ProcessGroupDisplay {
  name: string;
  pid: number;
  count: number;
  memoryMb: number;
  cpuPercent: number;
  isHibernated: boolean;
  isProtected: boolean;
}

/** Display model for installed applications and leftover files. */
export interface InstalledAppDisplay {
  id: string;
  name: string;
  path: string;
  appSizeMb: number;
  leftoverMb: number;
  totalSizeMb: number;
  isScanning?: boolean;
}

/** Application-level granted permissions with usage telemetry. */
export interface AppPermissionDisplay {
  id: string;
  name: string;
  bundleId: string;
  permissions: string[];
  lastUsed: string;
  isGranted: boolean;
  settingsUrl: string;
}

/** Default application permissions telemetry. */
export const DEFAULT_APP_PERMISSIONS: AppPermissionDisplay[] = [
  {
    id: 'antigravity',
    name: 'Antigravity IDE',
    bundleId: 'com.google.antigravity',
    permissions: ['Accessibility', 'Full Disk Access', 'Developer Tools'],
    lastUsed: 'Active now',
    isGranted: true,
    settingsUrl: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility',
  },
  {
    id: 'vscode',
    name: 'Visual Studio Code',
    bundleId: 'com.microsoft.VSCode',
    permissions: ['Full Disk Access', 'Developer Tools'],
    lastUsed: 'Last accessed: 15 mins ago',
    isGranted: true,
    settingsUrl: 'x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles',
  },
  {
    id: 'terminal',
    name: 'Terminal',
    bundleId: 'com.apple.Terminal',
    permissions: ['Full Disk Access', 'Developer Tools'],
    lastUsed: 'Last accessed: Today, 14:10',
    isGranted: true,
    settingsUrl: 'x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles',
  },
  {
    id: 'slack',
    name: 'Slack',
    bundleId: 'com.tinyspeck.slackmacgap',
    permissions: ['Notifications', 'Microphone', 'Camera'],
    lastUsed: 'Last accessed: 2 hours ago',
    isGranted: true,
    settingsUrl: 'x-apple.systempreferences:com.apple.preference.notifications',
  },
  {
    id: 'chrome',
    name: 'Google Chrome',
    bundleId: 'com.google.Chrome',
    permissions: ['Screen Recording', 'Microphone', 'Camera'],
    lastUsed: 'Last accessed: Yesterday, 18:24',
    isGranted: true,
    settingsUrl: 'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture',
  },
  {
    id: 'zoom',
    name: 'Zoom Workplace',
    bundleId: 'us.zoom.xos',
    permissions: ['Microphone', 'Camera', 'Accessibility'],
    lastUsed: 'Last accessed: 3 days ago',
    isGranted: true,
    settingsUrl: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Camera',
  },
  {
    id: 'docker',
    name: 'Docker Desktop',
    bundleId: 'com.docker.docker',
    permissions: ['Privileged Helper', 'Network Extensions'],
    lastUsed: 'Last accessed: Today, 11:05',
    isGranted: true,
    settingsUrl: 'x-apple.systempreferences:com.apple.preference.security',
  },
];
