import React, { useState, useEffect, useCallback } from 'react';
import { GlassCard, GlassButton, formatBytes } from '@voltzity/ui';
import { AppWindow, HardDrive, RefreshCw, Search, Trash2, ShieldCheck } from 'lucide-react';

export type MobileCleanupSubTab = 'apps' | 'storage';

interface ProcessDto {
  app_name: string;
  primary_pid: number;
  total_memory_bytes: number;
  total_cpu_percentage: number;
  process_count: number;
  is_protected: boolean;
}

interface JunkFolderDto {
  id: string;
  category: string;
  title: string;
  path: string;
  size_bytes: number;
}

/**
 * Mobile Cleanup View (Apps & Storage — Free for all users).
 * Powered by live `voltzity-core` Tauri IPC process and storage scanners.
 */
export const MobileCleanupView: React.FC = () => {
  const [subTab, setSubTab] = useState<MobileCleanupSubTab>('apps');
  const [processes, setProcesses] = useState<ProcessDto[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [junkFolders, setJunkFolders] = useState<JunkFolderDto[]>([]);
  const [storageUsed, setStorageUsed] = useState<number>(0);
  const [storageTotal, setStorageTotal] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  const refreshCleanup = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      if (subTab === 'apps') {
        const list = await invoke<ProcessDto[]>('get_process_telemetry');
        if (Array.isArray(list)) setProcesses(list);
      } else {
        const [mob, junk] = await Promise.all([
          invoke<any>('get_mobile_telemetry').catch(() => null),
          invoke<JunkFolderDto[]>('scan_detailed_junk_mobile').catch(() => []),
        ]);
        if (mob) {
          setStorageUsed(Number(mob.storage_used_bytes ?? 0));
          setStorageTotal(Number(mob.storage_total_bytes ?? 0));
        }
        if (Array.isArray(junk)) setJunkFolders(junk);
      }
    } catch {
      // Ignore outside Tauri runtime
    } finally {
      setIsRefreshing(false);
    }
  }, [subTab]);

  useEffect(() => {
    refreshCleanup();
  }, [refreshCleanup]);

  const handleCleanJunk = async (folder: JunkFolderDto) => {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('trash_items', { paths: [folder.path], dryRun: false });
      setJunkFolders((prev) => prev.filter((f) => f.id !== folder.id));
      setNotice(`Cleaned ${folder.title} (${formatBytes(folder.size_bytes)})`);
      setTimeout(() => setNotice(null), 3500);
    } catch (err) {
      setNotice(`Failed to clean ${folder.title}: ${String(err)}`);
      setTimeout(() => setNotice(null), 3500);
    }
  };

  const filteredProcesses = processes.filter((p) =>
    p.app_name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div className="space-y-4 pb-20">
      {/* Top Sub-tabs + Refresh button matching Desktop CLEANUP */}
      <div className="flex items-center justify-between gap-2">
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
          disabled={isRefreshing}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
          onClick={refreshCleanup}
        >
          Refresh
        </GlassButton>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
          {notice}
        </div>
      )}

      {/* Apps Sub-tab */}
      {subTab === 'apps' && (
        <GlassCard className="p-4 space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Filter applications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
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
        </GlassCard>
      )}

      {/* Storage Sub-tab */}
      {subTab === 'storage' && (
        <GlassCard className="p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Device Storage</h3>
              <p className="text-[11px] text-slate-500 font-mono">
                {formatBytes(storageUsed)} / {formatBytes(storageTotal)} used
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {junkFolders.map((folder) => (
              <div
                key={folder.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{folder.title}</div>
                  <div className="text-[10px] font-mono text-slate-500 truncate">
                    {folder.category} • {formatBytes(folder.size_bytes)}
                  </div>
                </div>
                <GlassButton size="sm" variant="volt" className="w-28 justify-center shrink-0" icon={<Trash2 className="w-3.5 h-3.5" />} onClick={() => handleCleanJunk(folder)}>
                  Clean
                </GlassButton>
              </div>
            ))}
            {junkFolders.length === 0 && (
              <div className="text-center py-6 text-xs text-slate-400">
                No accessible cache directories found in app sandbox.
              </div>
            )}
          </div>
        </GlassCard>
      )}
    </div>
  );
};
