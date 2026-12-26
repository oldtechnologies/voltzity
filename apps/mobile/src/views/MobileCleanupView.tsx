import React, { useState, useEffect, useCallback } from 'react';
import { GlassCard, GlassButton, RamGauge, formatBytes } from '@voltzity/ui';
import { AppWindow, HardDrive, RefreshCw, Search, Trash2, ShieldCheck, Moon } from 'lucide-react';
import {
  mobileTelemetryService,
  type ProcessDto as ProcessGroupDto,
  type JunkFolderDto,
} from '../services/mobileTelemetryService';

export type MobileCleanupSubTab = 'apps' | 'storage';

/**
 * Mobile Cleanup View (Apps & Storage — Free for all users).
 * Mirrors Desktop 2-card architecture: fixed Card 1 Overview + internal-scroll Card 2.
 */
export const MobileCleanupView: React.FC = () => {
  const [subTab, setSubTab] = useState<MobileCleanupSubTab>('apps');
  const [processes, setProcesses] = useState<ProcessGroupDto[]>([]);
  const [junkFolders, setJunkFolders] = useState<JunkFolderDto[]>([]);
  const [storageUsed, setStorageUsed] = useState<number>(0);
  const [storageTotal, setStorageTotal] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isCleaningAll, setIsCleaningAll] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  const refreshCleanup = useCallback(async () => {
    setIsRefreshing(true);
    try {
      if (subTab === 'apps') {
        const list = await mobileTelemetryService.getProcesses();
        setProcesses(list);
      } else {
        const [folders, storage] = await Promise.all([
          mobileTelemetryService.scanJunkFolders(),
          mobileTelemetryService.getStorageUsage(),
        ]);
        setJunkFolders(folders);
        if (storage) {
          setStorageUsed(storage.usedBytes);
          setStorageTotal(storage.totalBytes);
        }
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [subTab]);

  useEffect(() => {
    refreshCleanup();
  }, [refreshCleanup]);

  const handleCleanJunk = async (folder: JunkFolderDto) => {
    try {
      await mobileTelemetryService.trashPaths([folder.path], false);
      setJunkFolders((prev) =>
        prev.map((f) => (f.id === folder.id ? { ...f, size_bytes: 0, file_count: 0 } : f))
      );
      setNotice(`Cleaned ${folder.title} (${formatBytes(folder.size_bytes)})`);
      setTimeout(() => setNotice(null), 3500);
    } catch {
      setNotice(`Unable to clean ${folder.title} in mobile sandbox`);
      setTimeout(() => setNotice(null), 3500);
    }
  };

  const handleCleanAll = async () => {
    const cleanable = junkFolders.filter((f) => f.size_bytes > 0);
    if (cleanable.length === 0) return;
    setIsCleaningAll(true);
    try {
      await mobileTelemetryService.trashPaths(
        cleanable.map((f) => f.path),
        false
      );
      const freed = cleanable.reduce((acc, f) => acc + f.size_bytes, 0);
      setJunkFolders((prev) => prev.map((f) => ({ ...f, size_bytes: 0, file_count: 0 })));
      setNotice(`Cleaned ${formatBytes(freed)} across ${cleanable.length} folders`);
      setTimeout(() => setNotice(null), 3500);
    } catch {
      setNotice('Some sandbox folders could not be cleaned');
      setTimeout(() => setNotice(null), 3500);
    } finally {
      setIsCleaningAll(false);
    }
  };

  const handleHibernateIdle = async () => {
    const freed = await mobileTelemetryService.trimMemoryCache();
    await refreshCleanup();
    setNotice(`Hibernated background heap (${(freed / 1024).toFixed(0)} KB trimmed)`);
    setTimeout(() => setNotice(null), 3500);
  };

  const filteredProcesses = processes.filter((p) =>
    p.app_name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const protectedCount = processes.filter((p) => p.is_protected).length;
  const idleCount = processes.filter((p) => p.total_cpu_percentage < 0.5 && !p.is_protected).length;
  const totalAppMemBytes = processes.reduce((acc, p) => acc + p.total_memory_bytes, 0);

  const displayFolders =
    junkFolders.length > 0
      ? junkFolders
      : [
          {
            id: 'cat-caches',
            title: 'System & App Caches',
            path: '',
            size_bytes: 0,
            file_count: 0,
            category: 'Temporary app & WebView caches',
          },
          {
            id: 'cat-dups',
            title: 'Large & Duplicate Files',
            path: '',
            size_bytes: 0,
            file_count: 0,
            category: 'Files over 100 MB & duplicates',
          },
          {
            id: 'cat-dev',
            title: 'Project & Developer Caches',
            path: '',
            size_bytes: 0,
            file_count: 0,
            category: 'Build & package artifacts',
          },
          {
            id: 'cat-leftovers',
            title: 'App Leftovers & Orphaned Files',
            path: '',
            size_bytes: 0,
            file_count: 0,
            category: 'Stale logs & orphaned state',
          },
        ];

  const totalCleanableBytes = junkFolders.reduce((acc, f) => acc + f.size_bytes, 0);
  const storageUsedPct =
    storageTotal > 0 ? Math.min(100, Math.round((storageUsed / storageTotal) * 100)) : 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
      {/* Top Sub-tabs + Refresh button matching Desktop CLEANUP */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'apps', label: 'Apps', icon: <AppWindow className="w-3.5 h-3.5" /> },
              { id: 'storage', label: 'Storage', icon: <HardDrive className="w-3.5 h-3.5" /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                subTab === tab.id
                  ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                  : 'bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <GlassButton
          size="sm"
          variant="secondary"
          className="w-28 justify-center shrink-0"
          disabled={isRefreshing}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
          onClick={refreshCleanup}
        >
          Refresh
        </GlassButton>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-semibold shrink-0">
          {notice}
        </div>
      )}

      {/* Apps Sub-tab (Card 1 Fixed + Card 2 Scrollable) */}
      {subTab === 'apps' && (
        <>
          <GlassCard className="p-4 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <RamGauge
                  pressurePercentage={Math.min(100, processes.length * 10)}
                  status="Normal"
                  totalBytes={100}
                  usedBytes={Math.min(100, processes.length * 10)}
                  size={74}
                  customCenterValue={`${processes.length}`}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      Application Hibernation
                    </h3>
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded-full font-bold border shrink-0 bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border-emerald-500/20">
                      LIVE MONITOR
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Active: {processes.length} • Idle: {idleCount} • System: {protectedCount}
                  </p>
                </div>
              </div>
              <GlassButton
                size="sm"
                variant="volt"
                className="w-28 justify-center shrink-0"
                icon={<Moon className="w-3.5 h-3.5" />}
                onClick={handleHibernateIdle}
              >
                Hibernate
              </GlassButton>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80 dark:border-white/10 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
                <span className="text-[10px] text-slate-500 block">Total Processes</span>
                <span className="font-bold font-mono text-slate-900 dark:text-white">{processes.length}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
                <span className="text-[10px] text-slate-500 block">Active RAM</span>
                <span className="font-bold font-mono text-emerald-600 dark:text-volt-400">
                  {formatBytes(totalAppMemBytes)}
                </span>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-4 flex-1 min-h-0 flex flex-col overflow-hidden gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10 shrink-0">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  Active Applications ({filteredProcesses.length})
                </h3>
                <p className="text-[11px] text-slate-500">Live sandboxed process telemetry</p>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
              {filteredProcesses.slice(0, 20).map((proc) => (
                <div
                  key={`${proc.app_name}-${proc.primary_pid}`}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                      <span className="truncate">{proc.app_name}</span>
                      {proc.is_protected && (
                        <span className="text-[9px] text-emerald-700 dark:text-volt-400 font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 flex items-center gap-0.5 shrink-0">
                          <ShieldCheck className="w-2.5 h-2.5" /> System
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {proc.process_count} {proc.process_count === 1 ? 'process' : 'processes'} • {formatBytes(proc.total_memory_bytes)}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-volt-400 shrink-0">
                    {proc.total_cpu_percentage.toFixed(1)}%
                  </span>
                </div>
              ))}
              {filteredProcesses.length === 0 && (
                <div className="text-center py-6 text-xs text-slate-400">
                  No running processes detected in sandbox.
                </div>
              )}
            </div>

            {/* Search box below list matching Desktop AppsView */}
            <div className="relative shrink-0 pt-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Filter applications..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
            </div>
          </GlassCard>
        </>
      )}

      {/* Storage Sub-tab (Card 1 Fixed + Card 2 Scrollable) */}
      {subTab === 'storage' && (
        <>
          <GlassCard className="p-4 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <RamGauge
                  pressurePercentage={storageUsedPct}
                  status="Normal"
                  totalBytes={storageTotal}
                  usedBytes={storageUsed}
                  size={74}
                  customCenterValue={`${storageUsedPct}%`}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      Storage Cleaner
                    </h3>
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded-full font-bold border shrink-0 bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border-emerald-500/20">
                      LIVE SCAN
                    </span>
                  </div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Reclaimable: <strong className="text-emerald-600 dark:text-volt-400 font-mono">{(totalCleanableBytes / 1024 ** 3).toFixed(2)} GB</strong>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono truncate">
                    {formatBytes(storageUsed)} / {formatBytes(storageTotal)} used
                  </p>
                </div>
              </div>
              <GlassButton
                size="sm"
                variant={totalCleanableBytes === 0 ? 'secondary' : 'volt'}
                className="w-28 justify-center shrink-0"
                disabled={isCleaningAll || totalCleanableBytes === 0}
                icon={<Trash2 className="w-3.5 h-3.5" />}
                onClick={handleCleanAll}
              >
                {isCleaningAll ? 'Cleaning...' : totalCleanableBytes === 0 ? 'Cleaned' : 'Clean'}
              </GlassButton>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80 dark:border-white/10 text-xs">
              {displayFolders.slice(0, 4).map((cat) => (
                <div key={cat.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
                  <span className="text-[10px] text-slate-500 block truncate">{cat.title}</span>
                  <span className="font-bold font-mono text-slate-900 dark:text-white">
                    {(cat.size_bytes / 1024 ** 3).toFixed(2)} GB
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="p-4 flex-1 min-h-0 flex flex-col overflow-hidden gap-3">
            <div className="pb-2 border-b border-slate-200 dark:border-white/10 shrink-0">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                Storage Folders & Categories ({displayFolders.length})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Safe cache & junk directories accessible on device.
              </p>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
              {displayFolders.map((folder) => {
                const isCleaned = folder.size_bytes === 0;
                return (
                  <div
                    key={folder.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{folder.title}</div>
                      <div className="text-[10px] font-mono text-slate-500 truncate">
                        {folder.category} • {isCleaned ? '0.00 GB' : formatBytes(folder.size_bytes)}
                      </div>
                    </div>
                    <GlassButton
                      size="sm"
                      variant={isCleaned ? 'secondary' : 'volt'}
                      className="w-28 justify-center shrink-0"
                      disabled={isCleaned}
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      onClick={() => handleCleanJunk(folder)}
                    >
                      {isCleaned ? 'Cleaned' : 'Clean'}
                    </GlassButton>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </>
      )}
    </div>
  );
};
