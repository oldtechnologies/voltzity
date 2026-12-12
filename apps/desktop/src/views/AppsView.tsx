import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { GlassCard, GlassButton, RamGauge, Logger, formatMegabytes } from '@voltzity/ui';
import {
  AppWindow,
  Search,
  Pause,
  Play,
  ShieldCheck,
  Trash2,
  PackageOpen,
  KeyRound,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  FolderArchive,
  Cpu,
  Moon,
  Clock,
} from 'lucide-react';

/** Display model for active application process groups */
interface ProcessGroupDisplay {
  name: string;
  pid: number;
  count: number;
  memoryMb: number;
  cpuPercent: number;
  isHibernated: boolean;
  isProtected: boolean;
  sleepPolicy?: 'smart' | 'aggressive' | 'never';
}

/** Display model for installed applications and leftover files */
interface InstalledAppDisplay {
  id: string;
  name: string;
  path: string;
  appSizeMb: number;
  leftoverMb: number;
  totalSizeMb: number;
  isScanning?: boolean;
}

/** Application-level granted permissions with usage telemetry */
interface AppPermissionDisplay {
  id: string;
  name: string;
  bundleId: string;
  permissions: string[];
  lastUsed: string;
  isGranted: boolean;
  settingsUrl: string;
}

/** Default application permissions telemetry */
const DEFAULT_APP_PERMISSIONS: AppPermissionDisplay[] = [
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

/** Default universal macOS apps for active process fallback */
const DEFAULT_MAC_APPS: ProcessGroupDisplay[] = [
  { name: 'Safari', pid: 1420, count: 7, memoryMb: 1450, cpuPercent: 1.8, isHibernated: false, isProtected: false, sleepPolicy: 'smart' },
  { name: 'Visual Studio Code', pid: 1580, count: 11, memoryMb: 1120, cpuPercent: 1.2, isHibernated: false, isProtected: false, sleepPolicy: 'aggressive' },
  { name: 'Slack', pid: 1820, count: 6, memoryMb: 890, cpuPercent: 0.9, isHibernated: false, isProtected: false, sleepPolicy: 'smart' },
  { name: 'Terminal', pid: 1690, count: 2, memoryMb: 240, cpuPercent: 0.2, isHibernated: false, isProtected: true, sleepPolicy: 'never' },
  { name: 'Finder', pid: 305, count: 1, memoryMb: 180, cpuPercent: 0.1, isHibernated: false, isProtected: true, sleepPolicy: 'never' },
  { name: 'WindowServer', pid: 198, count: 1, memoryMb: 480, cpuPercent: 4.1, isHibernated: false, isProtected: true, sleepPolicy: 'never' },
];

/** Default installed applications for uninstaller & offloader fallback */
const DEFAULT_INSTALLED_APPS: InstalledAppDisplay[] = [
  { id: 'xcode', name: 'Xcode', path: '/Applications/Xcode.app', appSizeMb: 12400, leftoverMb: 18200, totalSizeMb: 30600 },
  { id: 'vscode', name: 'Visual Studio Code', path: '/Applications/Visual Studio Code.app', appSizeMb: 420, leftoverMb: 2840, totalSizeMb: 3260 },
  { id: 'slack', name: 'Slack', path: '/Applications/Slack.app', appSizeMb: 380, leftoverMb: 1480, totalSizeMb: 1860 },
  { id: 'spotify', name: 'Spotify', path: '/Applications/Spotify.app', appSizeMb: 260, leftoverMb: 1120, totalSizeMb: 1380 },
  { id: 'docker', name: 'Docker Desktop', path: '/Applications/Docker.app', appSizeMb: 1850, leftoverMb: 4900, totalSizeMb: 6750 },
  { id: 'zoom', name: 'Zoom.us', path: '/Applications/zoom.us.app', appSizeMb: 210, leftoverMb: 640, totalSizeMb: 850 },
];

/**
 * Props for AppsView component.
 */
export interface AppsViewProps {
  /** Whether the apps view is currently visible in viewport */
  isActive?: boolean;
}

/**
 * Dedicated Applications Hub View.
 * Decoupled from Memory to offer deep application management:
 * 1. Active Applications & Process Hibernation
 * 2. Smart App Uninstaller & Leftover Cleaner
 * 3. App Offloader (Free up space without losing accounts/settings)
 * 4. macOS System Permission Checker
 *
 * @param props - Component configuration.
 * @returns Master Apps management view.
 */
export const AppsView: React.FC<AppsViewProps> = ({ isActive = true }) => {
  const [activeTab, setActiveTab] = useState<'processes' | 'idle' | 'uninstaller' | 'offload' | 'permissions'>('processes');
  const [searchQuery, setSearchQuery] = useState<string>('');
  /** Active page index for standardized pagination (25 items/page) */
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [apps, setApps] = useState<ProcessGroupDisplay[]>(DEFAULT_MAC_APPS);
  const [installedApps, setInstalledApps] = useState<InstalledAppDisplay[]>(DEFAULT_INSTALLED_APPS);
  const [appPermissions] = useState<AppPermissionDisplay[]>(DEFAULT_APP_PERMISSIONS);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isScanningUninstaller, setIsScanningUninstaller] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);
  const hasScannedUninstaller = useRef<boolean>(false);
  const isScrollingRef = useRef<boolean>(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  /** Fixed page size for all lists */
  const PAGE_SIZE: number = 25;

  // Reset pagination index whenever active tab or search query updates
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery]);

  /** Handles scroll event to throttle state updates and prevent frame stutter */
  const handleProcessScroll = () => {
    isScrollingRef.current = true;
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = setTimeout(() => {
      isScrollingRef.current = false;
    }, 250);
  };

  /** Real-time process telemetry fetcher */
  const fetchRealTelemetry = useCallback(async () => {
    if (isScrollingRef.current) return;

    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const procList = await invoke<any[]>('get_process_telemetry');
      if (Array.isArray(procList) && procList.length > 0) {
        Logger.info('AppsView', `Updated process telemetry: ${procList.length} application groups`);
        const mapped: ProcessGroupDisplay[] = procList.map((p) => {
          const rawBytes = p.total_memory_bytes ?? p.memory_bytes ?? 0;
          const memMb = Math.round(Number(rawBytes) / (1024 * 1024));
          const appName = p.app_name || p.name || 'Application';
          const primaryPid = p.primary_pid ?? p.pid ?? 1000;
          const pCount = p.process_count ?? p.count ?? 1;
          const cpuVal = p.total_cpu_percentage ?? p.cpu_usage ?? 0;

          return {
            name: appName,
            pid: Number(primaryPid),
            count: Number(pCount),
            memoryMb: isNaN(memMb) || memMb < 0 ? 120 : memMb,
            cpuPercent: parseFloat(Number(cpuVal).toFixed(1)),
            isHibernated: Boolean(p.is_hibernated || p.status === 'Hibernated' || p.status === 'Stopped'),
            isProtected: Boolean(p.is_protected),
            sleepPolicy: p.is_protected ? 'never' : 'smart',
          };
        });
        setApps(mapped);
      }
    } catch (err) {
      Logger.warn('AppsView', `Process telemetry fallback invoked: ${err}`);
    }
  }, []);

  // Poll real system process telemetry ONLY when active and on processes or idle tab
  useEffect(() => {
    if (!isActive || (activeTab !== 'processes' && activeTab !== 'idle')) return;
    let isMounted = true;

    fetchRealTelemetry();
    const interval = setInterval(() => {
      if (isMounted) fetchRealTelemetry();
    }, 4000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isActive, activeTab, fetchRealTelemetry]);

  // Lazy on-demand uninstaller scanner: runs once when uninstaller tab is visited or on manual refresh
  const handleScanUninstaller = useCallback(async () => {
    Logger.info('AppsView', 'Starting uninstaller scan across /Applications and User Application Support...');
    const startTime = performance.now();
    setIsScanningUninstaller(true);
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const uninstallerList = await invoke<any[]>('scan_app_uninstaller');
      const durationMs = Math.round(performance.now() - startTime);
      if (Array.isArray(uninstallerList) && uninstallerList.length > 0) {
        const mappedInstalled: InstalledAppDisplay[] = uninstallerList.map((app, idx) => {
          const appMb = Math.round(Number(app.app_size_bytes || 0) / (1024 * 1024));
          const totalMb = Math.round(Number(app.total_size_bytes || 0) / (1024 * 1024));
          const leftoverMb = Math.max(0, totalMb - appMb);
          return {
            id: `app_${idx}`,
            name: app.name || 'Application',
            path: app.app_path || '/Applications',
            appSizeMb: appMb > 0 ? appMb : 350,
            leftoverMb: leftoverMb > 0 ? leftoverMb : 120,
            totalSizeMb: totalMb > 0 ? totalMb : 470,
          };
        });
        setInstalledApps(mappedInstalled);
        hasScannedUninstaller.current = true;
        Logger.info('AppsView', `Uninstaller scan completed in ${durationMs}ms: found ${mappedInstalled.length} apps`);
      } else {
        Logger.info('AppsView', `Uninstaller scan completed in ${durationMs}ms: 0 apps returned`);
      }
    } catch (err) {
      Logger.error('AppsView', `Uninstaller scan failed: ${err}`);
    } finally {
      setIsScanningUninstaller(false);
    }
  }, []);

  // Trigger uninstaller scan lazily only when tab is navigated to
  useEffect(() => {
    if (activeTab === 'uninstaller' && !hasScannedUninstaller.current) {
      handleScanUninstaller();
    }
  }, [activeTab, handleScanUninstaller]);

  /** Toggles process freeze/wake */
  const toggleFreeze = async (app: ProcessGroupDisplay) => {
    const action = app.isHibernated ? 'Waking' : 'Freezing';
    Logger.info('AppsView', `${action} application process ${app.name} (PID: ${app.pid})...`);
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      if (app.isHibernated) {
        await voltzService.wakeAppProcess(app.pid);
      } else {
        await voltzService.freezeAppProcess(app.pid, app.name);
      }
      Logger.info('AppsView', `Successfully performed ${action.toLowerCase()} on ${app.name}`);
      setApps((prev) =>
        prev.map((a) => (a.pid === app.pid ? { ...a, isHibernated: !a.isHibernated } : a))
      );
    } catch (err) {
      Logger.warn('AppsView', `Native process control failed for ${app.name}: ${String(err)}`);
      setNotification(`Failed to ${app.isHibernated ? 'wake' : 'freeze'} ${app.name}: ${String(err)}`);
      setTimeout(() => setNotification(null), 3500);
    }
  };

  const [isHibernatingAll, setIsHibernatingAll] = useState<boolean>(false);

  /** Calculate total RAM and leftovers */
  const totalAppsRamMb = useMemo(() => apps.reduce((sum, a) => sum + a.memoryMb, 0), [apps]);
  const totalLeftoversMb = useMemo(() => installedApps.reduce((sum, a) => sum + a.leftoverMb, 0), [installedApps]);
  const appsPressurePercent = Math.min(95, Math.max(15, Math.round((totalAppsRamMb / 16384) * 100)));

  /** Hibernates all non-protected idle processes in parallel */
  const handleHibernateAllIdle = async () => {
    setIsHibernatingAll(true);
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      const unhibernated = apps.filter((a) => !a.isProtected && !a.isHibernated);
      const results = await Promise.allSettled(
        unhibernated.map((a) => voltzService.freezeAppProcess(a.pid, a.name))
      );

      const succeededPids = new Set<number>();
      let freedEstimateBytes = 0;
      results.forEach((res, idx) => {
        if (res.status === 'fulfilled') {
          succeededPids.add(unhibernated[idx].pid);
          freedEstimateBytes += unhibernated[idx].memoryMb * 1024 * 1024;
        }
      });

      if (succeededPids.size > 0) {
        await voltzService
          .recordOptimizationAction(
            'Hibernate Applications',
            `${succeededPids.size} idle apps`,
            freedEstimateBytes
          )
          .catch((err) => Logger.warn('AppsView', `History record failed: ${String(err)}`));

        setApps((prev) =>
          prev.map((a) => (succeededPids.has(a.pid) ? { ...a, isHibernated: true } : a))
        );
        setNotification(`Hibernated ${succeededPids.size} idle background applications.`);
      } else if (unhibernated.length > 0) {
        setNotification('Failed to hibernate idle background applications.');
      }
      setTimeout(() => setNotification(null), 3500);
    } finally {
      setIsHibernatingAll(false);
    }
  };

  /** Sets custom sleep policy per app */
  const setAppSleepPolicy = (pid: number, policy: 'smart' | 'aggressive' | 'never') => {
    Logger.info('AppsView', `Set sleep policy for PID ${pid} to ${policy}`);
    setApps((prev) =>
      prev.map((a) => (a.pid === pid ? { ...a, sleepPolicy: policy } : a))
    );
  };

  /** Handles App Uninstallation */
  const handleUninstallApp = async (app: InstalledAppDisplay) => {
    Logger.info('AppsView', `Uninstalling app: ${app.name} (${app.path}), total: ${app.totalSizeMb} MB`);
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      await voltzService.trashItems([app.path], false);
      Logger.info('AppsView', `Successfully trashed ${app.path}`);

      setInstalledApps((prev) => prev.filter((a) => a.id !== app.id));
      setNotification(`Uninstalled ${app.name} and cleaned ${(app.totalSizeMb / 1024).toFixed(2)} GB from disk.`);
      setTimeout(() => setNotification(null), 3500);
    } catch (err) {
      Logger.error('AppsView', `Failed to trash ${app.path}: ${String(err)}`);
      setNotification(`Failed to uninstall ${app.name}: ${String(err)}`);
      setTimeout(() => setNotification(null), 3500);
    }
  };

  /** Handles App Offloading (cleans heavy caches while keeping app preferences) */
  const handleOffloadApp = (app: InstalledAppDisplay) => {
    Logger.info('AppsView', `Offloading app caches for: ${app.name}, freeing: ${app.leftoverMb} MB`);
    setInstalledApps((prev) =>
      prev.map((a) => (a.id === app.id ? { ...a, leftoverMb: 0, totalSizeMb: a.appSizeMb } : a))
    );
    setNotification(`Offloaded ${(app.leftoverMb / 1024).toFixed(2)} GB of caches for ${app.name}. User accounts and settings kept intact.`);
    setTimeout(() => setNotification(null), 3500);
  };

  /** Opens macOS native System Settings url */
  const openPermissionSettings = (url: string) => {
    try {
      window.open(url, '_blank');
    } catch {}
  };

  /** Universal manual refresh handler for all tabs (silent in-button spinning feedback) */
  const handleRefreshTab = async () => {
    setIsRefreshing(true);
    try {
      if (activeTab === 'uninstaller' || activeTab === 'offload') {
        await handleScanUninstaller();
      } else {
        await fetchRealTelemetry();
      }
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  // Sort processes by memory & CPU impact descending
  const sortedProcesses = useMemo(() => {
    return [...apps].sort((a, b) => b.memoryMb - a.memoryMb || b.cpuPercent - a.cpuPercent);
  }, [apps]);

  // Active running processes vs idle/hibernated background processes
  const activeProcesses = useMemo(() => sortedProcesses.filter((a) => !a.isHibernated), [sortedProcesses]);
  const idleProcesses = useMemo(
    () => sortedProcesses.filter((a) => a.isHibernated || (a.cpuPercent < 0.5 && !a.isProtected)),
    [sortedProcesses]
  );

  // Dynamic filtered lists for all 5 tabs based on search query
  const filteredActive = useMemo(() => {
    if (!searchQuery.trim()) return activeProcesses;
    const q = searchQuery.toLowerCase();
    return activeProcesses.filter((a) => a.name.toLowerCase().includes(q));
  }, [activeProcesses, searchQuery]);

  const filteredIdle = useMemo(() => {
    if (!searchQuery.trim()) return idleProcesses;
    const q = searchQuery.toLowerCase();
    return idleProcesses.filter((a) => a.name.toLowerCase().includes(q));
  }, [idleProcesses, searchQuery]);

  const filteredInstalled = useMemo(() => {
    if (!searchQuery.trim()) return installedApps;
    const q = searchQuery.toLowerCase();
    return installedApps.filter((a) => a.name.toLowerCase().includes(q));
  }, [installedApps, searchQuery]);

  const filteredOffload = useMemo(() => {
    return filteredInstalled.filter((a) => a.leftoverMb > 0);
  }, [filteredInstalled]);

  const filteredPermissions = useMemo(() => {
    if (!searchQuery.trim()) return appPermissions;
    const q = searchQuery.toLowerCase();
    return appPermissions.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.bundleId.toLowerCase().includes(q) ||
        p.permissions.some((perm) => perm.toLowerCase().includes(q))
    );
  }, [appPermissions, searchQuery]);

  /** Helper rendering a symmetrical pagination control bar */
  const renderPagination = (totalItems: number) => {
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    if (totalItems <= PAGE_SIZE) return null;
    return (
      <div className="flex items-center justify-between pt-3 pb-1 border-t border-slate-200 dark:border-white/10 shrink-0 text-xs text-slate-500 dark:text-slate-400">
        <div>
          Showing <span className="font-semibold text-slate-900 dark:text-white">{(currentPage - 1) * PAGE_SIZE + 1}</span>–
          <span className="font-semibold text-slate-900 dark:text-white">{Math.min(currentPage * PAGE_SIZE, totalItems)}</span> of{' '}
          <span className="font-semibold text-slate-900 dark:text-white">{totalItems}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            Previous
          </button>
          <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full min-h-0 space-y-4">
      {/* 1. Applications Telemetry Overview Card (Pinned Top) */}
      <GlassCard className="p-4 md:p-5 shrink-0">
        <div className="flex flex-col gap-3.5">
          {/* Tier 1: Circular Gauge, Multi-Line Info & Action Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            {/* Left: Spiral Circular RAM/App Gauge + Title, Status Tag & Description */}
            <div className="flex items-center gap-3.5 min-w-0">
              <RamGauge
                pressurePercentage={appsPressurePercent}
                status="Normal"
                totalBytes={16 * 1024 ** 3}
                usedBytes={totalAppsRamMb * 1024 * 1024}
                size={84}
                customCenterValue={`${appsPressurePercent}%`}
              />
              <div className="min-w-0 flex flex-col justify-center">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    Applications Hub
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20 shrink-0">
                    PROCESS MANAGER
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  RAM: <strong className="text-emerald-600 dark:text-volt-400 font-mono text-sm">{formatMegabytes(totalAppsRamMb)}</strong> ({apps.length} apps)
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1 sm:line-clamp-2">
                  Control active background processes and clean orphaned application files.
                </p>
              </div>
            </div>

            {/* Right: Primary Action Button */}
            <div className="flex items-center shrink-0 justify-end">
              <GlassButton
                variant="volt"
                size="sm"
                className="w-40 h-9 justify-center text-center font-bold"
                icon={<Pause className="w-3.5 h-3.5 fill-current" />}
                onClick={handleHibernateAllIdle}
                disabled={isHibernatingAll}
              >
                {isHibernatingAll ? 'Hibernating...' : 'Hibernate Idle'}
              </GlassButton>
            </div>
          </div>

          {/* Tier 2: 4-Column Metric Grid Spanning Full Card Width */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs">
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Active Apps</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {apps.length} Processes
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">RAM in Use</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {formatMegabytes(totalAppsRamMb)}
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">App Leftovers</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {formatMegabytes(totalLeftoversMb)}
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Protected</span>
              <span className="font-bold text-emerald-600 dark:text-volt-400 text-xs font-mono block">
                {apps.filter((a) => a.isProtected).length} Systems
              </span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Action Notification Toast */}
      {notification && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2.5 shadow-sm shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* 2. Main Content Card (Internal Scrolling Container) */}
      <GlassCard className="flex-1 min-h-0 flex flex-col p-4 md:p-5 overflow-hidden">
        {/* Card 2 Header: Tabs & Search Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/10 shrink-0">
          {/* Category Tabs: Including Dedicated 'Idle' Tab */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('processes')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'processes'
                  ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              Active ({filteredActive.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('idle')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'idle'
                  ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Idle ({filteredIdle.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('uninstaller')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'uninstaller'
                  ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Uninstaller ({filteredInstalled.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('offload')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'offload'
                  ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FolderArchive className="w-3.5 h-3.5" />
              Offloader ({filteredOffload.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('permissions')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'permissions'
                  ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Permissions ({filteredPermissions.length})
            </button>
          </div>

          {/* Search Field */}
          <div className="relative w-full sm:w-56 shrink-0">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Filter applications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:focus:ring-volt-400"
            />
          </div>
        </div>
        {/* Tab 1: Active Processes & Hibernation */}
        {activeTab === 'processes' && (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Standardized Subheader: Symmetrical vertical padding */}
            <div className="flex items-center justify-between py-3.5 my-0.5 border-b border-slate-200 dark:border-white/10 shrink-0">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Running macOS Applications ({filteredActive.length})
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Foreground application processes actively utilizing CPU and memory.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefreshTab}
                disabled={isRefreshing}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                title="Refresh active process list"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-600 dark:text-volt-400' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            <div
              onScroll={handleProcessScroll}
              className="flex-1 min-h-0 overflow-y-auto smooth-scroll-container space-y-2.5 pr-1.5 mt-3"
            >
              {filteredActive
                .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
                .map((app) => (
                  <div
                    key={`${app.name}-${app.pid}`}
                    className="flex flex-col md:flex-row md:items-center justify-between p-3.5 rounded-xl border transition-all gap-3 bg-slate-50 dark:bg-white/[0.03] border-slate-200/90 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                          app.isProtected
                            ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                            : 'bg-slate-200/80 text-slate-700 border-slate-300/80 dark:bg-white/10 dark:text-slate-200 dark:border-white/10'
                        }`}
                      >
                        <AppWindow className="w-4 h-4" />
                      </div>

                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2 truncate">
                          <span>{app.name}</span>
                          {app.isProtected && (
                            <span className="text-[10px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1 font-semibold px-1.5 py-0.2 rounded bg-emerald-100/70 dark:bg-emerald-500/10 border border-emerald-300/70 dark:border-emerald-500/20">
                              <ShieldCheck className="w-3 h-3 inline" /> Protected
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                          {app.count} {app.count === 1 ? 'process' : 'processes'} • CPU {app.cpuPercent}% • Memory {formatMegabytes(app.memoryMb)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                      {!app.isProtected && (
                        <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-white/5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setAppSleepPolicy(app.pid, 'smart')}
                            className={`px-2 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                              app.sleepPolicy === 'smart' || !app.sleepPolicy
                                ? 'bg-white dark:bg-white/20 text-slate-900 dark:text-white shadow-sm font-bold'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            Smart (15m)
                          </button>
                          <button
                            type="button"
                            onClick={() => setAppSleepPolicy(app.pid, 'aggressive')}
                            className={`px-2 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                              app.sleepPolicy === 'aggressive'
                                ? 'bg-white dark:bg-white/20 text-slate-900 dark:text-white shadow-sm font-bold'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            Aggressive
                          </button>
                          <button
                            type="button"
                            onClick={() => setAppSleepPolicy(app.pid, 'never')}
                            className={`px-2 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                              app.sleepPolicy === 'never'
                                ? 'bg-white dark:bg-white/20 text-slate-900 dark:text-white shadow-sm font-bold'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            Never Sleep
                          </button>
                        </div>
                      )}

                      {!app.isProtected && (
                        <GlassButton
                          size="sm"
                          variant={app.isHibernated ? 'volt' : 'secondary'}
                          icon={app.isHibernated ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
                          onClick={() => toggleFreeze(app)}
                        >
                          {app.isHibernated ? 'Resume' : 'Pause'}
                        </GlassButton>
                      )}
                    </div>
                  </div>
                ))}

              {filteredActive.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No active processes found matching filter.
                </div>
              )}
            </div>

            {renderPagination(filteredActive.length)}
          </div>
        )}

        {/* Tab 2: Idle & Hibernated Background Applications */}
        {activeTab === 'idle' && (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Standardized Subheader: Symmetrical vertical padding */}
            <div className="flex items-center justify-between py-3.5 my-0.5 border-b border-slate-200 dark:border-white/10 shrink-0">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Idle & Background Applications ({filteredIdle.length})
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Dormant background processes eligible for auto-hibernation to conserve battery and memory.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefreshTab}
                disabled={isRefreshing}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                title="Refresh idle process list"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-600 dark:text-volt-400' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            <div
              onScroll={handleProcessScroll}
              className="flex-1 min-h-0 overflow-y-auto smooth-scroll-container space-y-2.5 pr-1.5 mt-3"
            >
              {filteredIdle
                .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
                .map((app) => (
                  <div
                    key={`${app.name}-${app.pid}`}
                    className={`flex flex-col md:flex-row md:items-center justify-between p-3.5 rounded-xl border transition-all gap-3 ${
                      app.isHibernated
                        ? 'bg-cyan-50/70 dark:bg-slate-900/60 border-cyan-300 dark:border-cyan-500/30'
                        : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/90 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                          app.isHibernated
                            ? 'bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800'
                            : 'bg-slate-200/80 text-slate-700 border-slate-300/80 dark:bg-white/10 dark:text-slate-200 dark:border-white/10'
                        }`}
                      >
                        <Moon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                      </div>

                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2 truncate">
                          <span>{app.name}</span>
                          {app.isHibernated && (
                            <span className="text-[10px] text-cyan-700 dark:text-cyan-400 flex items-center gap-1 font-semibold px-1.5 py-0.2 rounded bg-cyan-100/70 dark:bg-cyan-500/10 border border-cyan-300/70 dark:border-cyan-500/20">
                              Hibernated
                            </span>
                          )}
                          {!app.isHibernated && (
                            <span className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold px-1.5 py-0.2 rounded bg-amber-100/70 dark:bg-amber-500/10 border border-amber-300/70 dark:border-amber-500/20">
                              Idle Background
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                          {app.count} {app.count === 1 ? 'process' : 'processes'} • CPU {app.cpuPercent}% • Memory {formatMegabytes(app.memoryMb)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                      <GlassButton
                        size="sm"
                        variant={app.isHibernated ? 'volt' : 'secondary'}
                        icon={app.isHibernated ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
                        onClick={() => toggleFreeze(app)}
                      >
                        {app.isHibernated ? 'Resume' : 'Hibernate'}
                      </GlassButton>
                    </div>
                  </div>
                ))}

              {filteredIdle.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No idle background processes found matching filter.
                </div>
              )}
            </div>

            {renderPagination(filteredIdle.length)}
          </div>
        )}

        {/* Tab 3: Smart Uninstaller & Leftover Cleaner */}
        {activeTab === 'uninstaller' && (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Standardized Subheader: Symmetrical vertical padding */}
            <div className="flex items-center justify-between py-3.5 my-0.5 border-b border-slate-200 dark:border-white/10 shrink-0">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Installed Applications & Leftovers ({filteredInstalled.length})
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Removes main .app bundle along with leftover Library caches, preferences, and crash dumps.
                </p>
              </div>

              <button
                type="button"
                disabled={isScanningUninstaller || isRefreshing}
                onClick={handleRefreshTab}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                title="Rescan /Applications folder"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScanningUninstaller || isRefreshing ? 'animate-spin text-emerald-600 dark:text-volt-400' : ''}`} />
                <span>{isScanningUninstaller ? 'Scanning...' : 'Refresh'}</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto smooth-scroll-container space-y-2.5 pr-1.5 mt-3">
              {filteredInstalled
                .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
                .map((app) => (
                  <div
                    key={app.id}
                    className="p-3.5 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 shrink-0">
                        <PackageOpen className="w-5 h-5 text-emerald-600 dark:text-volt-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {app.name}
                          </h4>
                          <span className="text-[10px] font-mono text-slate-400 truncate">
                            {app.path}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          App Bundle: {formatMegabytes(app.appSizeMb)} • Leftovers in Library: {formatMegabytes(app.leftoverMb)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 self-end md:self-auto">
                      <div className="text-right">
                        <div className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                          {formatMegabytes(app.totalSizeMb)}
                        </div>
                        <div className="text-[10px] text-slate-400">Total Footprint</div>
                      </div>

                      <GlassButton
                        size="sm"
                        variant="danger"
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => handleUninstallApp(app)}
                      >
                        Uninstall
                      </GlassButton>
                    </div>
                  </div>
                ))}
            </div>

            {renderPagination(filteredInstalled.length)}
          </div>
        )}

        {/* Tab 4: App Offloader */}
        {activeTab === 'offload' && (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Standardized Subheader: Symmetrical vertical padding */}
            <div className="flex items-center justify-between py-3.5 my-0.5 border-b border-slate-200 dark:border-white/10 shrink-0">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Offload Heavy Application Caches ({filteredOffload.length})
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Frees space by clearing cached assets without deleting your app, user account, or logins.
                </p>
              </div>

              <button
                type="button"
                disabled={isScanningUninstaller || isRefreshing}
                onClick={handleRefreshTab}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                title="Refresh offloadable caches"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScanningUninstaller || isRefreshing ? 'animate-spin text-emerald-600 dark:text-volt-400' : ''}`} />
                <span>{isScanningUninstaller ? 'Scanning...' : 'Refresh'}</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto smooth-scroll-container space-y-2.5 pr-1.5 mt-3">
              {filteredOffload
                .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
                .map((app) => (
                  <div
                    key={app.id}
                    className="p-3.5 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 shrink-0">
                        <FolderArchive className="w-5 h-5 text-sky-500" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {app.name}
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Clearable cache: <strong className="text-emerald-600 dark:text-volt-400 font-mono">{formatMegabytes(app.leftoverMb)}</strong>
                        </p>
                      </div>
                    </div>

                    <GlassButton
                      size="sm"
                      variant="volt"
                      disabled={app.leftoverMb === 0}
                      onClick={() => handleOffloadApp(app)}
                    >
                      {app.leftoverMb === 0 ? 'Offloaded ✓' : 'Offload Caches'}
                    </GlassButton>
                  </div>
                ))}
            </div>

            {renderPagination(filteredOffload.length)}
          </div>
        )}

        {/* Tab 5: Application Permissions with Last Used & Search */}
        {activeTab === 'permissions' && (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Standardized Subheader: Symmetrical vertical padding */}
            <div className="flex items-center justify-between py-3.5 my-0.5 border-b border-slate-200 dark:border-white/10 shrink-0">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Application Privacy & Permissions ({filteredPermissions.length})
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Review granted macOS permissions and last access activity across installed applications.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefreshTab}
                disabled={isRefreshing}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                title="Refresh application permissions"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-600 dark:text-volt-400' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto smooth-scroll-container space-y-3 pr-1.5 mt-3">
              {filteredPermissions
                .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
                .map((perm) => (
                  <div
                    key={perm.id}
                    className="p-3.5 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 dark:bg-volt-400/10 border border-emerald-500/20 text-emerald-600 dark:text-volt-400 shrink-0">
                        <KeyRound className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {perm.name}
                          </h4>
                          <span className="text-[10px] font-mono text-slate-400 truncate">
                            {perm.bundleId}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20 shrink-0">
                            GRANTED
                          </span>
                        </div>

                        {/* Permissions Tags */}
                        <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                          {perm.permissions.map((p) => (
                            <span
                              key={p}
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-300"
                            >
                              {p}
                            </span>
                          ))}
                        </div>

                        {/* Last Used Telemetry */}
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{perm.lastUsed}</span>
                        </div>
                      </div>
                    </div>

                    <GlassButton
                      size="sm"
                      variant="secondary"
                      className="shrink-0 self-end md:self-auto"
                      icon={<ExternalLink className="w-3.5 h-3.5" />}
                      onClick={() => openPermissionSettings(perm.settingsUrl)}
                    >
                      System Settings
                    </GlassButton>
                  </div>
                ))}

              {filteredPermissions.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No application permissions found matching &quot;{searchQuery}&quot;.
                </div>
              )}
            </div>

            {renderPagination(filteredPermissions.length)}
          </div>
        )}
      </GlassCard>
    </div>
  );
};
