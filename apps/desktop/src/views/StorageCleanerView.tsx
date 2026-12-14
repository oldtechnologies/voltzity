import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { GlassCard, GlassButton, RamGauge } from '@voltzity/ui';
import {
  Trash2,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  AlertCircle,
  Folder,
  SlidersHorizontal,
  CheckSquare,
  Square,
  X,
  ChevronRight,
} from 'lucide-react';

/**
 * Storage item category representation.
 */
interface CleanupModule {
  id: string;
  name: string;
  description: string;
  path: string;
  estimatedMb: number;
  fileCount: number;
  isScanning: boolean;
  isCleaned: boolean;
}

/**
 * Detailed subfolder representation for granular itemized selection.
 */
interface DetailedFolderItem {
  id: string;
  category: string;
  name: string;
  path: string;
  size_bytes: number;
  file_count: number;
  selected: boolean;
}

/**
 * Completely redesigned Storage Cleaner dashboard with real scan, macOS trash confirmation,
 * granular subfolder inspection, and individual folder selection.
 *
 * @returns Master Storage Cleaner view.
 */
export const StorageCleanerView: React.FC = () => {
  const [modules, setModules] = useState<CleanupModule[]>([
    {
      id: 'system_junk',
      name: 'System & App Caches',
      description: 'Temporary application caches, crash logs, and diagnostic files.',
      path: '~/Library/Caches',
      estimatedMb: 4280, // 4.28 GB
      fileCount: 14820,
      isScanning: false,
      isCleaned: false,
    },
    {
      id: 'duplicates',
      name: 'Large & Duplicate Files',
      description: 'Files over 100 MB and identical copies taking up unnecessary space.',
      path: '~/Downloads',
      estimatedMb: 3620, // 3.62 GB
      fileCount: 18,
      isScanning: false,
      isCleaned: false,
    },
    {
      id: 'dev_bloat',
      name: 'Project & Developer Caches',
      description: 'Stale node_modules, Rust target builds, and Xcode DerivedData untouched for > 14 days.',
      path: '~/Projects',
      estimatedMb: 8940, // 8.94 GB
      fileCount: 42100,
      isScanning: false,
      isCleaned: false,
    },
    {
      id: 'app_leftovers',
      name: 'App Leftovers & Orphaned Files',
      description: 'Remnant support folders, preferences, and caches from uninstalled applications.',
      path: '~/Library/Application Support',
      estimatedMb: 1850, // 1.85 GB
      fileCount: 340,
      isScanning: false,
      isCleaned: false,
    },
  ]);

  /** Itemized granular folders list */
  const [detailedFolders, setDetailedFolders] = useState<DetailedFolderItem[]>([]);
  /** State of granular folder inspector modal */
  const [isInspectModalOpen, setIsInspectModalOpen] = useState<boolean>(false);
  /** Active category ID being inspected in the detailed folder modal (null = all) */
  const [activeInspectCategory, setActiveInspectCategory] = useState<string | null>(null);
  /** Confirmation modal for single module */
  const [confirmModalModule, setConfirmModalModule] = useState<CleanupModule | null>(null);
  /** Toast feedback message */
  const [cleanedNotification, setCleanedNotification] = useState<string | null>(null);
  /** Cleaning state for single module */
  const [isCleaning, setIsCleaning] = useState<boolean>(false);
  /** Cleaning state for bulk clean */
  const [isCleaningAll, setIsCleaningAll] = useState<boolean>(false);

  const fetchDetailed = useCallback(async () => {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const items = await invoke<DetailedFolderItem[]>('scan_detailed_junk');
      if (items && items.length > 0) {
        setDetailedFolders(items);
        const matchCategory = (modId: string, cat: string) => {
          const c = cat.toLowerCase();
          if (modId === 'system_junk') return c.includes('cache') || c.includes('log') || c.includes('browser');
          if (modId === 'dev_bloat') return c.includes('dev') || c.includes('xcode') || c.includes('project');
          if (modId === 'duplicates') return c.includes('download') || c.includes('large');
          if (modId === 'app_leftovers') return c.includes('leftover') || c.includes('support');
          return false;
        };
        setModules((prev) =>
          prev.map((m) => {
            const matched = items.filter((it) => matchCategory(m.id, it.category));
            const totalBytes = matched.reduce((acc, it) => acc + it.size_bytes, 0);
            const totalFiles = matched.reduce((acc, it) => acc + it.file_count, 0);
            return {
              ...m,
              estimatedMb: Math.round(totalBytes / (1024 * 1024)),
              fileCount: totalFiles,
              isCleaned: totalBytes === 0,
            };
          })
        );
      }
    } catch {
      // Leave empty when IPC is unavailable
    }
  }, []);

  // Fetch detailed subfolder items on mount
  useEffect(() => {
    fetchDetailed();
  }, [fetchDetailed]);

  /** Triggers a real rescan of target category */
  const handleScan = async (id: string) => {
    setModules((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isScanning: true } : m))
    );
    await fetchDetailed();
    setModules((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isScanning: false } : m))
    );
  };

  /** Initiates clean confirmation dialog */
  const requestClean = (mod: CleanupModule) => {
    setConfirmModalModule(mod);
  };

  /** Executes real trash moving via Tauri IPC */
  const executeClean = async () => {
    if (!confirmModalModule) return;
    setIsCleaning(true);

    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      const catMatches = (modId: string, cat: string) => {
        const c = cat.toLowerCase();
        if (modId === 'system_junk') return c.includes('cache') || c.includes('log') || c.includes('browser');
        if (modId === 'dev_bloat') return c.includes('dev') || c.includes('xcode') || c.includes('project');
        if (modId === 'duplicates') return c.includes('download') || c.includes('large');
        if (modId === 'app_leftovers') return c.includes('leftover') || c.includes('support');
        return false;
      };

      const targetItems = detailedFolders.filter(
        (f) => f.size_bytes > 0 && catMatches(confirmModalModule.id, f.category)
      );
      const targetPaths = targetItems.map((f) => f.path);

      if (targetPaths.length === 0) {
        setConfirmModalModule(null);
        setCleanedNotification(`No cleanable subfolders found in ${confirmModalModule.name}.`);
        setTimeout(() => setCleanedNotification(null), 4000);
        return;
      }

      const result = await voltzService.trashItems(targetPaths, false);
      const freedGb = (result.freed_bytes / (1024 ** 3)).toFixed(2);
      const trashedSet = new Set(result.paths);

      setDetailedFolders((prev) =>
        prev.map((f) =>
          trashedSet.has(f.path) || targetPaths.includes(f.path)
            ? { ...f, size_bytes: 0, file_count: 0, selected: false }
            : f
        )
      );
      setModules((prev) =>
        prev.map((m) =>
          m.id === confirmModalModule.id
            ? { ...m, estimatedMb: 0, fileCount: 0, isCleaned: true }
            : m
        )
      );

      setConfirmModalModule(null);
      setCleanedNotification(`Moved ${freedGb} GB of ${confirmModalModule.name} safely to macOS Trash.`);
      setTimeout(() => setCleanedNotification(null), 4000);
    } catch (err) {
      setConfirmModalModule(null);
      setCleanedNotification(`Failed to clean ${confirmModalModule.name}: ${String(err)}`);
      setTimeout(() => setCleanedNotification(null), 5000);
    } finally {
      setIsCleaning(false);
    }
  };

  /** Master 1-Click Clean for all reclaimable junk */
  const handleCleanAll = async () => {
    const targetPaths = detailedFolders
      .filter((f) => f.selected && f.size_bytes > 0)
      .map((f) => f.path);

    if (targetPaths.length === 0) {
      setCleanedNotification('No cleanable items selected.');
      setTimeout(() => setCleanedNotification(null), 3500);
      return;
    }

    setIsCleaningAll(true);

    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      const result = await voltzService.trashItems(targetPaths, false);
      const totalFreed = (result.freed_bytes / (1024 ** 3)).toFixed(2);

      setModules((prev) =>
        prev.map((m) => ({ ...m, estimatedMb: 0, fileCount: 0, isCleaned: true }))
      );
      setDetailedFolders((prev) =>
        prev.map((f) =>
          targetPaths.includes(f.path) ? { ...f, size_bytes: 0, file_count: 0, selected: false } : f
        )
      );
      setCleanedNotification(`Clean complete! Freed ${totalFreed} GB. All junk moved safely to macOS Trash.`);
      setTimeout(() => setCleanedNotification(null), 4000);
    } catch (err) {
      setCleanedNotification(`Clean failed: ${String(err)}`);
      setTimeout(() => setCleanedNotification(null), 4000);
    } finally {
      setIsCleaningAll(false);
    }
  };

  /** Toggles selection of a specific detailed folder */
  const toggleFolderSelection = (id: string) => {
    setDetailedFolders((prev) =>
      prev.map((f) => (f.id === id ? { ...f, selected: !f.selected } : f))
    );
  };



  /** Active module name being inspected */
  const activeModuleName = useMemo(
    () => modules.find((m) => m.id === activeInspectCategory)?.name,
    [modules, activeInspectCategory]
  );

  /** Filtered detailed folders for active category */
  const visibleDetailedFolders: DetailedFolderItem[] = useMemo(() => {
    if (!activeInspectCategory) return detailedFolders;
    const catMap: Record<string, string[]> = {
      system_junk: ['caches', 'logs'],
      caches: ['caches', 'logs'],
      duplicates: ['downloads', 'large'],
      downloads: ['downloads', 'large'],
      dev_bloat: ['dev bloat', 'projects'],
      projects: ['dev bloat', 'projects'],
      app_leftovers: ['app leftovers', 'leftovers', 'logs'],
      leftovers: ['app leftovers', 'leftovers', 'logs'],
    };
    const targets = catMap[activeInspectCategory] || [activeInspectCategory.toLowerCase()];
    const filtered = detailedFolders.filter((f) =>
      targets.some((t) => f.category.toLowerCase().includes(t))
    );
    return filtered.length > 0 ? filtered : detailedFolders;
  }, [detailedFolders, activeInspectCategory]);

  /** Total reclaimable memory */
  const totalReclaimableGb = (
    modules.reduce((acc, m) => acc + m.estimatedMb, 0) / 1024
  ).toFixed(1);

  /** Selected items statistics */
  const selectedCount = detailedFolders.filter((f) => f.selected && f.size_bytes > 0).length;
  const selectedBytes = detailedFolders
    .filter((f) => f.selected)
    .reduce((acc, f) => acc + f.size_bytes, 0);
  const selectedGb = (selectedBytes / (1024 * 1024 * 1024)).toFixed(2);

  /** Whether all visible non-cleaned folders are currently selected */
  const allVisibleSelected = useMemo(() => {
    const selectable = visibleDetailedFolders.filter((f) => f.size_bytes > 0);
    return selectable.length > 0 && selectable.every((f) => f.selected);
  }, [visibleDetailedFolders]);

  /** Toggles all visible folders */
  const handleToggleAllVisible = () => {
    const targetState = !allVisibleSelected;
    setDetailedFolders((prev) =>
      prev.map((f) =>
        visibleDetailedFolders.some((vf) => vf.id === f.id && vf.size_bytes > 0)
          ? { ...f, selected: targetState }
          : f
      )
    );
  };

  return (
    <div className="flex flex-col h-full min-h-0 space-y-4">
      {/* 1. System Storage Overview Card (Pinned Top) */}
      <GlassCard className="p-4 md:p-5 shrink-0">
        <div className="flex flex-col gap-3.5">
          {/* Tier 1: Circular Gauge, Multi-Line Info & Action Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            {/* Left: Spiral Circular Storage Gauge + Title, Status Tag & Description */}
            <div className="flex items-center gap-3.5 min-w-0">
              <RamGauge
                pressurePercentage={78}
                status="Normal"
                totalBytes={512 * 1024 ** 3}
                usedBytes={400 * 1024 ** 3}
                size={84}
                customCenterValue="78%"
              />
              <div className="min-w-0 flex flex-col justify-center">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    Macintosh HD
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20 shrink-0">
                    APFS HEALTHY
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Cleanable: <strong className="text-emerald-600 dark:text-volt-400 font-mono text-sm">{totalReclaimableGb} GB</strong>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1 sm:line-clamp-2">
                  Caches, duplicate downloads, and leftover application logs ready to clean.
                </p>
              </div>
            </div>

            {/* Right: Primary Action Button */}
            <div className="flex items-center shrink-0 justify-end">
              <GlassButton
                variant="volt"
                size="sm"
                className="w-40 h-9 justify-center text-center font-bold"
                icon={<Trash2 className={`w-3.5 h-3.5 ${isCleaningAll ? 'animate-bounce' : 'fill-current'}`} />}
                onClick={handleCleanAll}
                disabled={isCleaningAll || totalReclaimableGb === '0.0'}
              >
                {isCleaningAll ? 'Cleaning...' : totalReclaimableGb === '0.0' ? 'Cleaned' : 'Clean All'}
              </GlassButton>
            </div>
          </div>

          {/* Tier 2: 4-Column Metric Grid Spanning Full Card Width */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs">
            {modules.map((m) => (
              <div key={m.id} className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
                <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">{m.name}</span>
                <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                  {m.isCleaned ? '0 GB' : `${(m.estimatedMb / 1024).toFixed(1)} GB`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </GlassCard>

      {/* Clean Success Notification */}
      {cleanedNotification && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2.5 shadow-sm shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{cleanedNotification}</span>
        </div>
      )}

      {/* 2. Detailed Storage Folders & Modules (Internal Scroll Container) */}
      <GlassCard className="flex-1 min-h-0 flex flex-col p-4 md:p-5 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10 shrink-0">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Storage Folders & Categories ({modules.length})
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Click any folder category to view and select individual directories to clean.
            </p>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto smooth-scroll-container space-y-3 pr-1.5 mt-3">
          {modules.map((mod) => (
            <div
              key={mod.id}
              onClick={() => {
                setActiveInspectCategory(mod.id);
                setIsInspectModalOpen(true);
              }}
              className="p-3.5 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/70 hover:bg-slate-100/80 dark:bg-white/[0.03] dark:hover:bg-white/[0.06] transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 shrink-0 group-hover:border-emerald-500/40 transition-colors">
                  <Folder className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-volt-400 transition-colors">
                      {mod.name}
                    </h4>
                    <span className="text-[10px] font-mono text-slate-400 truncate">
                      {mod.path}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {mod.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0 self-end md:self-auto">
                <div className="text-right">
                  <div className="text-xs font-extrabold font-mono text-slate-900 dark:text-white">
                    {mod.isCleaned ? (
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        Cleaned ✓
                      </span>
                    ) : (
                      `${(mod.estimatedMb / 1024).toFixed(2)} GB`
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    {mod.fileCount > 0 ? `${mod.fileCount.toLocaleString()} items` : '0 items'}
                  </div>
                </div>

                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => handleScan(mod.id)}
                    title="Rescan folder"
                    disabled={mod.isScanning}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${mod.isScanning ? 'animate-spin' : ''}`} />
                  </button>

                  <GlassButton
                    variant={mod.isCleaned ? 'secondary' : 'volt'}
                    size="sm"
                    className="h-9 w-28 justify-center whitespace-nowrap"
                    onClick={() => requestClean(mod)}
                    disabled={mod.isCleaned || mod.estimatedMb === 0 || mod.isScanning}
                  >
                    {mod.isCleaned ? 'Cleaned' : 'Clean'}
                  </GlassButton>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors shrink-0" />
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* 3. Granular Folder & Subfolder Inspection Modal with Checkboxes (Full-Window Portal) */}
      {isInspectModalOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            onClick={() => setIsInspectModalOpen(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
          />

          <div className="relative w-full max-w-2xl max-h-[85vh] rounded-2xl bg-white dark:bg-[#0e1422] border border-slate-200 dark:border-white/15 p-6 shadow-2xl z-10 flex flex-col text-slate-900 dark:text-slate-100">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 dark:bg-volt-400/10 border border-emerald-500/20 dark:border-volt-400/20 text-emerald-600 dark:text-volt-400">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {activeModuleName ? `Inspect & Select: ${activeModuleName}` : 'Inspect & Select Folders'}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Select only the specific directories and caches you wish to move to Trash.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsInspectModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Selection Toolbar: Smart Single Toggle Checkbox */}
            <div className="py-3 flex items-center justify-between gap-3 text-xs shrink-0">
              <button
                type="button"
                onClick={handleToggleAllVisible}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 font-semibold transition-colors cursor-pointer flex items-center gap-2"
                title={allVisibleSelected ? 'Deselect All Folders' : 'Select All Folders'}
              >
                {allVisibleSelected ? (
                  <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
                <span>{allVisibleSelected ? 'All Selected' : 'Select All'}</span>
              </button>

              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Selected: <strong className="text-emerald-600 dark:text-volt-400">{selectedCount}</strong> / {visibleDetailedFolders.length} folders ({selectedGb} GB)
              </div>
            </div>

            {/* Folder Checkbox List (Scrollable) */}
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1 smooth-scroll-container">
              {visibleDetailedFolders.map((folder) => {
                const folderMb = (folder.size_bytes / (1024 * 1024)).toFixed(1);
                const isCleaned = folder.size_bytes === 0;

                return (
                  <div
                    key={folder.id}
                    onClick={() => !isCleaned && toggleFolderSelection(folder.id)}
                    className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      folder.selected && !isCleaned
                        ? 'border-emerald-500/50 bg-emerald-500/5 dark:border-volt-400/50 dark:bg-volt-400/5'
                        : isCleaned
                        ? 'border-slate-200/50 dark:border-white/5 opacity-50 bg-slate-50/50 dark:bg-white/[0.01]'
                        : 'border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="shrink-0 text-emerald-600 dark:text-volt-400">
                        {isCleaned ? (
                          <CheckCircle2 className="w-4 h-4 text-slate-400" />
                        ) : folder.selected ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {folder.name}
                          </span>
                          <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-400">
                            {folder.category}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                          {folder.path}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold font-mono text-slate-900 dark:text-white">
                        {isCleaned ? 'Cleaned' : `${folderMb} MB`}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {folder.file_count > 0 ? `${folder.file_count.toLocaleString()} files` : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer: Clean & Preserved Selection (Cancel & Clean Selected removed as requested) */}
            <div className="pt-3.5 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-4 mt-3 shrink-0 text-xs">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400 shrink-0" />
                Folder selections are saved. Clean directly via the main Storage view.
              </span>

              <button
                type="button"
                onClick={() => setIsInspectModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold text-xs hover:opacity-90 transition-all cursor-pointer shadow-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 4. Single Module Confirmation Modal (Full-Window Portal) */}
      {confirmModalModule && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            onClick={() => setConfirmModalModule(null)}
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
          />

          <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#0e1422] border border-slate-200 dark:border-white/10 p-6 shadow-2xl z-10 text-slate-900 dark:text-slate-100">
            <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400 mb-3">
              <ShieldAlert className="w-6 h-6" />
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                Move to macOS Trash?
              </h4>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Voltzity will safely move approximately{' '}
              <strong className="text-slate-900 dark:text-white">
                {(confirmModalModule.estimatedMb / 1024).toFixed(2)} GB
              </strong>{' '}
              of files from <code className="font-mono text-[11px] bg-slate-100 dark:bg-white/10 px-1 py-0.5 rounded">{confirmModalModule.path}</code> to your macOS Trash.
            </p>

            <div className="my-4 p-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>100% Safe:</strong> Files are never deleted permanently. You can open your macOS Trash at any time to restore any item.
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => setConfirmModalModule(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeClean}
                disabled={isCleaning}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                {isCleaning ? 'Moving to Trash...' : 'Confirm & Move to Trash'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
