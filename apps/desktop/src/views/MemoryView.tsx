import React, { useState, useEffect } from 'react';
import { GlassCard, GlassButton, RamGauge, Logger } from '@voltzity/ui';
import {
  Zap,
  SlidersHorizontal,
  CheckCircle,
  CheckSquare,
  Square,
  Database,
} from 'lucide-react';

/**
 * Props for MemoryView component.
 */
export interface MemoryViewProps {
  /** Whether the memory view is currently visible */
  isActive?: boolean;
}

/**
 * Individual memory optimization target item (real background application).
 */
export interface MemoryTarget {
  id: string;
  pid: number;
  name: string;
  description: string;
  estimatedBytes: number;
  selected: boolean;
}

/**
 * Dedicated Memory Optimization and Telemetry View.
 * Provides real-time RAM pressure monitoring, granular target selection,
 * macOS kernel memory policies, and automated memory compaction.
 *
 * @param props - Component configuration properties.
 * @returns Master Memory optimization view.
 */
export const MemoryView: React.FC<MemoryViewProps> = ({ isActive = true }) => {
  /** RAM pressure percentage from 0 to 100 */
  const [pressure, setPressure] = useState<number>(0);
  /** Real-time virtual memory breakdown */
  const [memoryMetrics, setMemoryMetrics] = useState({
    totalBytes: 0,
    usedBytes: 0,
    activeBytes: 0,
    wiredBytes: 0,
    compressedBytes: 0,
    reclaimableBytes: 0,
  });

  /** Whether the Fix action is currently flushing memory */
  const [isPurging, setIsPurging] = useState<boolean>(false);
  /** Whether telemetry is connected to real macOS host kernel */
  const [isLiveTelemetry, setIsLiveTelemetry] = useState<boolean>(false);

  // Real non-system background apps eligible for memory hibernation
  const [memoryTargets, setMemoryTargets] = useState<MemoryTarget[]>([]);
  const [showNotification, setShowNotification] = useState<string | null>(null);

  // Poll real system memory telemetry from Tauri IPC ONLY when active
  useEffect(() => {
    if (!isActive) return;
    let isMounted = true;

    const fetchRealTelemetry = async () => {
      try {
        const { voltzService } = await import('../services/tauri/voltzService');
        const [telemetry, procList]: [any, any[]] = await Promise.all([
          voltzService.getMemoryTelemetry(),
          voltzService.getProcessTelemetry().catch(() => []),
        ]);
        if (isMounted && telemetry) {
          setIsLiveTelemetry(true);
          const usedBytes = Number(telemetry.used_bytes ?? telemetry.usedBytes ?? 0);
          const totalBytes = Number(telemetry.total_bytes ?? telemetry.totalBytes ?? 0);
          const pressureVal =
            telemetry.pressure_percentage != null
              ? Math.round(Number(telemetry.pressure_percentage))
              : totalBytes > 0
              ? Math.round((usedBytes / totalBytes) * 100)
              : 0;

          setPressure(isNaN(pressureVal) ? 0 : Math.min(Math.max(pressureVal, 0), 100));
          setMemoryMetrics({
            totalBytes,
            usedBytes,
            activeBytes: Number(telemetry.active_bytes ?? telemetry.activeBytes ?? 0),
            wiredBytes: Number(telemetry.wired_bytes ?? telemetry.wiredBytes ?? 0),
            compressedBytes: Number(telemetry.compressed_bytes ?? telemetry.compressedBytes ?? 0),
            reclaimableBytes: Number(telemetry.reclaimable_bytes ?? telemetry.reclaimableBytes ?? 0),
          });
        }

        if (isMounted && Array.isArray(procList)) {
          const candidates = procList
            .filter(
              (p) =>
                !p.is_protected &&
                !p.is_hibernated &&
                !p.is_suspended &&
                Number(p.primary_pid ?? 0) > 0 &&
                Number(p.total_memory_bytes ?? 0) > 10 * 1024 * 1024
            )
            .sort((a, b) => Number(b.total_memory_bytes ?? 0) - Number(a.total_memory_bytes ?? 0))
            .slice(0, 6);

          setMemoryTargets((prev) => {
            const prevSelected = new Map(prev.map((t) => [t.id, t.selected]));
            return candidates.map((p, idx) => {
              const pid = Number(p.primary_pid);
              const id = `proc_${pid}`;
              const cpu = Number(p.total_cpu_percentage ?? 0);
              const count = Number(p.process_count ?? 1);
              return {
                id,
                pid,
                name: p.app_name || 'Application',
                description: `${count} ${count === 1 ? 'process' : 'processes'} • Idle working set (CPU ${cpu.toFixed(1)}%) — hibernate to release RAM`,
                estimatedBytes: Number(p.total_memory_bytes ?? 0),
                selected: prevSelected.has(id) ? Boolean(prevSelected.get(id)) : idx < 2 && cpu < 5,
              };
            });
          });
        }
      } catch (err) {
        if (isMounted) {
          setIsLiveTelemetry(false);
        }
        Logger.warn('MemoryView', `Memory telemetry fetch failed: ${String(err)}`);
      }
    };

    fetchRealTelemetry();
    const interval = setInterval(fetchRealTelemetry, 4000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isActive]);

  /** Toggles individual memory target */
  const toggleTarget = (id: string) => {
    setMemoryTargets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, selected: !t.selected } : t))
    );
  };

  /** Master Fix action: hibernates selected background apps, trims heap, and refreshes OS telemetry */
  const handleInstantFix = async () => {
    const selected = memoryTargets.filter((t) => t.selected);
    if (selected.length === 0 || isPurging) return;

    setIsPurging(true);
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      let hibernatedBytes = 0;
      let hibernatedCount = 0;

      for (const target of selected) {
        try {
          await voltzService.freezeAppProcess(target.pid, target.name);
          hibernatedBytes += target.estimatedBytes;
          hibernatedCount += 1;
        } catch (err) {
          Logger.warn('MemoryView', `Could not hibernate ${target.name} (${target.pid}): ${String(err)}`);
        }
      }

      const freedHeapBytes = await voltzService.trimMemoryCache();
      const totalReclaimed = hibernatedBytes + freedHeapBytes;

      await voltzService.recordOptimizationAction(
        'Hibernate Memory Targets',
        `${hibernatedCount} background apps`,
        totalReclaimed
      );

      const telemetry: any = await voltzService.getMemoryTelemetry();
      if (telemetry) {
        const usedBytes = Number(telemetry.used_bytes ?? telemetry.usedBytes ?? 0);
        const totalBytes = Number(telemetry.total_bytes ?? telemetry.totalBytes ?? 0);
        const pressureVal =
          telemetry.pressure_percentage != null
            ? Math.round(Number(telemetry.pressure_percentage))
            : totalBytes > 0
            ? Math.round((usedBytes / totalBytes) * 100)
            : 0;
        setPressure(isNaN(pressureVal) ? 0 : Math.min(Math.max(pressureVal, 0), 100));
        setMemoryMetrics({
          totalBytes,
          usedBytes,
          activeBytes: Number(telemetry.active_bytes ?? telemetry.activeBytes ?? 0),
          wiredBytes: Number(telemetry.wired_bytes ?? telemetry.wiredBytes ?? 0),
          compressedBytes: Number(telemetry.compressed_bytes ?? telemetry.compressedBytes ?? 0),
          reclaimableBytes: Number(telemetry.reclaimable_bytes ?? telemetry.reclaimableBytes ?? 0),
        });
      }

      const fixedIds = new Set(selected.map((s) => s.id));
      setMemoryTargets((prev) => prev.filter((t) => !fixedIds.has(t.id)));

      const reclaimedLabel =
        totalReclaimed >= 1024 ** 3
          ? `${(totalReclaimed / 1024 ** 3).toFixed(2)} GB`
          : `${Math.round(totalReclaimed / (1024 * 1024))} MB`;
      setShowNotification(
        hibernatedCount > 0
          ? `Hibernated ${hibernatedCount} background ${hibernatedCount === 1 ? 'app' : 'apps'} (${reclaimedLabel} working set released).`
          : `App heap trimmed (${reclaimedLabel} released).`
      );
      setTimeout(() => setShowNotification(null), 4000);
    } catch (err) {
      Logger.warn('MemoryView', `Memory purge failed: ${String(err)}`);
      setShowNotification(`Memory purge failed: ${String(err)}`);
      setTimeout(() => setShowNotification(null), 3500);
    } finally {
      setIsPurging(false);
    }
  };

  const selectedTargetsCount = memoryTargets.filter((t) => t.selected).length;
  const selectedTargetsBytes = memoryTargets
    .filter((t) => t.selected)
    .reduce((acc, t) => acc + t.estimatedBytes, 0);
  const selectedTargetsGb = (selectedTargetsBytes / 1024 ** 3).toFixed(1);

  return (
    <div className="flex flex-col h-full min-h-0 space-y-4">
      {/* 1. System Memory Telemetry Card (Pinned Top) */}
      <GlassCard className="p-4 md:p-5 shrink-0">
        <div className="flex flex-col gap-3.5">
          {/* Tier 1: Circular Gauge, Multi-Line Info & Action Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            {/* Left: Spiral Circular RAM Gauge + Title, Status Tag & Description */}
            <div className="flex items-center gap-3.5 min-w-0">
              <RamGauge
                pressurePercentage={pressure}
                status={pressure >= 85 ? 'Critical' : pressure >= 70 ? 'Warning' : 'Normal'}
                usedBytes={memoryMetrics.usedBytes}
                totalBytes={memoryMetrics.totalBytes}
                size={84}
                customCenterValue={`${Math.round(pressure)}%`}
              />
              <div className="min-w-0 flex flex-col justify-center">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    System Memory
                  </h3>
                  {isLiveTelemetry && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20 shrink-0">
                      LIVE macOS KERNEL
                    </span>
                  )}
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Selected: <strong className="text-emerald-600 dark:text-volt-400 font-mono text-sm">{selectedTargetsGb} GB</strong> ({selectedTargetsCount} targets)
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1 sm:line-clamp-2">
                  Real-time memory metrics sampled from macOS host virtual memory manager.
                </p>
              </div>
            </div>

            {/* Right: Primary Action Button */}
            <div className="flex items-center shrink-0 justify-end">
              <GlassButton
                variant="volt"
                size="sm"
                className="w-40 h-9 justify-center text-center font-bold"
                icon={<Zap className={`w-3.5 h-3.5 ${isPurging ? 'animate-bounce' : 'fill-current'}`} />}
                onClick={handleInstantFix}
                disabled={isPurging || selectedTargetsCount === 0}
              >
                {isPurging ? 'Fixing...' : selectedTargetsCount === 0 ? 'Select Targets' : 'Fix Selected'}
              </GlassButton>
            </div>
          </div>

          {/* Tier 2: 4-Column Metric Grid Spanning Full Card Width */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs">
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Active Pages</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {(memoryMetrics.activeBytes / 1024 ** 3).toFixed(1)} GB
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Wired Memory</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {(memoryMetrics.wiredBytes / 1024 ** 3).toFixed(1)} GB
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Compressed</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {(memoryMetrics.compressedBytes / 1024 ** 3).toFixed(1)} GB
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Reclaimable</span>
              <span className="font-bold text-emerald-600 dark:text-volt-400 text-xs font-mono block">
                {(memoryMetrics.reclaimableBytes / 1024 ** 3).toFixed(1)} GB
              </span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Fix Notification Toast */}
      {showNotification && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2.5 shadow-sm shrink-0">
          <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{showNotification}</span>
        </div>
      )}

      {/* 2. Granular Memory Targets & Policies (Internal Scroll Container) */}
      <GlassCard className="flex-1 min-h-0 flex flex-col p-4 md:p-5 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10 shrink-0">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
              Memory Targets & Kernel Policies
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Select which memory areas to reclaim and configure kernel swap policies.
            </p>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto smooth-scroll-container space-y-2.5 pr-1.5 mt-3">
          {/* Section 1: Reclaimable Memory Targets */}
          <div className="pt-1 pb-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Reclaimable Memory Targets
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-volt-400 font-bold">
                  {selectedTargetsCount} Selected
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 font-semibold">
                {selectedTargetsGb} GB Selected
              </span>
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              Select specific memory areas and background caches to release immediately.
            </p>
          </div>

          {/* Selectable Memory Targets List */}
          {memoryTargets.map((target) => (
            <div
              key={target.id}
              onClick={() => toggleTarget(target.id)}
              className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer min-h-[64px] ${
                target.selected
                  ? 'border-emerald-500/50 bg-emerald-500/5 dark:border-volt-400/50 dark:bg-volt-400/5'
                  : 'border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-emerald-600 dark:text-volt-400 shrink-0">
                  <Database className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {target.name}
                    </h4>
                    <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-volt-400 shrink-0">
                      {(target.estimatedBytes / 1024 ** 2).toFixed(0)} MB
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {target.description}
                  </p>
                </div>
              </div>

              <div className="text-emerald-600 dark:text-volt-400 shrink-0">
                {target.selected ? (
                  <CheckSquare className="w-5 h-5" />
                ) : (
                  <Square className="w-5 h-5 text-slate-400" />
                )}
              </div>
            </div>
          ))}
          </div>
        </GlassCard>
      </div>
    );
  };
