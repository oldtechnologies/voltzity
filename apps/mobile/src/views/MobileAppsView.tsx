import React, { useState, useMemo } from 'react';
import { GlassCard, GlassButton } from '@voltzity/ui';
import { AppWindow, Search, XCircle, Zap, CheckCircle2 } from 'lucide-react';

/**
 * Mobile application process model.
 */
export interface MobileAppItem {
  /** Unique package identifier */
  id: string;
  /** Human-readable app title */
  name: string;
  /** Memory footprint in Megabytes */
  memoryMb: number;
  /** CPU load percentage */
  cpuPercent: number;
  /** Package name */
  packageName: string;
  /** Whether the process is protected against background kill */
  isProtected?: boolean;
}

/** Default mock apps list on mobile */
const INITIAL_MOBILE_APPS: MobileAppItem[] = [
  { id: '1', name: 'Google Chrome', memoryMb: 420, cpuPercent: 4.8, packageName: 'com.android.chrome' },
  { id: '2', name: 'Spotify Music', memoryMb: 245, cpuPercent: 2.1, packageName: 'com.spotify.music' },
  { id: '3', name: 'Instagram', memoryMb: 380, cpuPercent: 3.5, packageName: 'com.instagram.android' },
  { id: '4', name: 'YouTube', memoryMb: 310, cpuPercent: 5.2, packageName: 'com.google.android.youtube' },
  { id: '5', name: 'Voltzity Mobile', memoryMb: 48, cpuPercent: 0.8, packageName: 'com.voltzity.mobile', isProtected: true },
  { id: '6', name: 'Slack', memoryMb: 215, cpuPercent: 1.4, packageName: 'com.Slack' },
  { id: '7', name: 'WhatsApp', memoryMb: 190, cpuPercent: 0.9, packageName: 'com.whatsapp' },
];

/**
 * Mobile Apps & Process Management View (Categorized under MISC).
 * Provides mobile background task inspection, memory consumption monitoring,
 * and high-efficiency background process pruning.
 *
 * @returns Mobile applications manager view.
 */
export const MobileAppsView: React.FC = () => {
  /** Active mobile processes list */
  const [apps, setApps] = useState<MobileAppItem[]>(INITIAL_MOBILE_APPS);
  /** Search filter keyword */
  const [searchQuery, setSearchQuery] = useState<string>('');
  /** Notification toast message */
  const [notification, setNotification] = useState<string | null>(null);

  /**
   * Filtered process list based on current user search keyword.
   *
   * @returns Array of matching mobile app items.
   */
  const filteredApps = useMemo<MobileAppItem[]>(() => {
    /** Lowercased search filter term */
    const term: string = searchQuery.trim().toLowerCase();
    if (!term) return apps;
    return apps.filter(
      (app: MobileAppItem) =>
        app.name.toLowerCase().includes(term) ||
        app.packageName.toLowerCase().includes(term)
    );
  }, [apps, searchQuery]);

  /** Total consumed memory across running processes */
  const totalAppsMemoryMb: number = useMemo<number>(() => {
    return apps.reduce((acc: number, app: MobileAppItem) => acc + app.memoryMb, 0);
  }, [apps]);

  /**
   * Terminates or compacts a background mobile application process.
   *
   * @param appId - Unique identifier of the app to terminate.
   * @returns void
   */
  const handleKillApp = (appId: string): void => {
    /** Target app being closed */
    const targetApp = apps.find((app: MobileAppItem) => app.id === appId);
    if (!targetApp) return;

    if (targetApp.isProtected) {
      setNotification(`${targetApp.name} is a protected core system service.`);
      setTimeout(() => setNotification(null), 2500);
      return;
    }

    setApps((prev: MobileAppItem[]) => prev.filter((app: MobileAppItem) => app.id !== appId));
    setNotification(`Closed ${targetApp.name} (freed ${targetApp.memoryMb} MB RAM).`);
    setTimeout(() => setNotification(null), 2500);
  };

  /**
   * Purges all non-essential background processes in one operation.
   *
   * @returns void
   */
  const handleKillAllBackground = (): void => {
    /** Total RAM freed from killing non-protected apps */
    const freedMb: number = apps
      .filter((app: MobileAppItem) => !app.isProtected)
      .reduce((acc: number, app: MobileAppItem) => acc + app.memoryMb, 0);

    setApps((prev: MobileAppItem[]) => prev.filter((app: MobileAppItem) => app.isProtected));
    setNotification(`Cleaned all background apps! Freed ${freedMb} MB RAM.`);
    setTimeout(() => setNotification(null), 3000);
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <AppWindow className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
            Apps & Background Tasks
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor running applications, memory consumption, and close tasks.
          </p>
        </div>

        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border border-emerald-500/20 font-bold shrink-0">
          {apps.length} ACTIVE
        </span>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Memory Consumption Hero Card */}
      <GlassCard glow="volt" className="p-4 flex items-center justify-between">
        <div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block uppercase font-mono">
            Active App Memory
          </span>
          <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">
            {totalAppsMemoryMb} MB
          </span>
          <span className="text-[11px] text-slate-400 block">Across {apps.length} processes</span>
        </div>

        <GlassButton
          size="sm"
          variant="volt"
          className="h-8 text-xs font-bold justify-center"
          icon={<Zap className="w-3.5 h-3.5" />}
          onClick={handleKillAllBackground}
        >
          Close All
        </GlassButton>
      </GlassCard>

      {/* Search Input Filter */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
          placeholder="Filter apps by name or package..."
          className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 dark:focus:border-volt-400"
        />
      </div>

      {/* Applications List */}
      <div className="space-y-2">
        {filteredApps.map((app: MobileAppItem) => (
          <GlassCard key={app.id} className="p-3 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300 shrink-0">
                <AppWindow className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {app.name}
                  </span>
                  {app.isProtected && (
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20 font-bold shrink-0">
                      SYSTEM
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-400 font-mono">
                  <span>{app.memoryMb} MB</span>
                  <span>•</span>
                  <span>{app.cpuPercent}% CPU</span>
                </div>
              </div>
            </div>

            {!app.isProtected && (
              <button
                type="button"
                onClick={() => handleKillApp(app.id)}
                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                title="Force close app"
              >
                <XCircle className="w-4 h-4" />
              </button>
            )}
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
