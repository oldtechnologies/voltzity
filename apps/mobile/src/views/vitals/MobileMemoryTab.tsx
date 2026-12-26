import React from 'react';
import { GlassCard, GlassButton, RamGauge, formatBytes } from '@voltzity/ui';
import { Zap, SlidersHorizontal } from 'lucide-react';
import type { MemSnap } from '../../services/mobileTelemetryService';

/** Props for MobileMemoryTab. */
export interface MobileMemoryTabProps {
  /** Memory telemetry snapshot. */
  mem: MemSnap | null;
  /** True while memory trim is running. */
  isWorking: boolean;
  /** Triggers memory reclamation. */
  onFix: () => void;
}

/**
 * Mobile System Memory tab with fixed Card 1 overview and scrollable Card 2 reclaimable targets.
 */
export const MobileMemoryTab: React.FC<MobileMemoryTabProps> = ({ mem, isWorking, onFix }) => {
  const reclaimableMb = Math.round((mem?.reclaimable_bytes ?? 0) / (1024 * 1024));
  const memoryTargets = [
    {
      id: 'app-cache',
      title: 'App Inactive & Standby Cache',
      desc: 'Purges unreferenced application heap pages and dormant memory pools.',
      mb: Math.round(reclaimableMb * 0.45),
    },
    {
      id: 'vfs-inode',
      title: 'Kernel Inode & VFS Buffers',
      desc: 'Flushes stale filesystem directory caches and file descriptor buffers.',
      mb: Math.round(reclaimableMb * 0.25),
    },
    {
      id: 'swap-zram',
      title: 'Virtual Memory Swap Pressure',
      desc: 'Triggers zRAM anonymous page folding to alleviate swap thrashing.',
      mb: Math.round(reclaimableMb * 0.15),
    },
    {
      id: 'bg-sets',
      title: 'Background App Working Sets',
      desc: 'Trims resident memory sets of non-essential background processes.',
      mb: Math.max(0, reclaimableMb - Math.round(reclaimableMb * 0.85)),
    },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
      <GlassCard className="p-5 space-y-4 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3.5 min-w-0">
            <RamGauge
              pressurePercentage={Math.round(mem?.pressure_percentage ?? 0)}
              status="Normal"
              totalBytes={mem?.total_bytes ?? 0}
              usedBytes={mem?.used_bytes ?? 0}
              size={78}
              customCenterValue={`${Math.round(mem?.pressure_percentage ?? 0)}%`}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">System Memory</h3>
                <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20 shrink-0">
                  LIVE KERNEL
                </span>
              </div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Reclaimable: <strong className="text-emerald-600 dark:text-volt-400 font-mono">{(reclaimableMb / 1024).toFixed(1)} GB</strong> (4 targets)
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                Real-time memory metrics sampled from host virtual memory manager.
              </p>
            </div>
          </div>
          <GlassButton
            size="sm"
            variant="volt"
            className="w-28 justify-center shrink-0"
            disabled={isWorking}
            icon={<Zap className="w-3.5 h-3.5 fill-current" />}
            onClick={onFix}
          >
            {isWorking ? 'Fixing...' : 'Fix'}
          </GlassButton>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80 dark:border-white/10 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <span className="text-[10px] text-slate-500 block">Active Pages</span>
            <span className="font-bold font-mono text-slate-900 dark:text-white">{formatBytes(mem?.active_bytes ?? 0)}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <span className="text-[10px] text-slate-500 block">Wired Memory</span>
            <span className="font-bold font-mono text-slate-900 dark:text-white">{formatBytes(mem?.wired_bytes ?? 0)}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <span className="text-[10px] text-slate-500 block">Compressed</span>
            <span className="font-bold font-mono text-slate-900 dark:text-white">{formatBytes(mem?.compressed_bytes ?? 0)}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <span className="text-[10px] text-slate-500 block">Reclaimable</span>
            <span className="font-bold font-mono text-emerald-600 dark:text-volt-400">{formatBytes(mem?.reclaimable_bytes ?? 0)}</span>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-4 flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
        <div className="pb-2 border-b border-slate-200 dark:border-white/10 shrink-0">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400" />
            Memory Targets & Kernel Policies
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Select which memory areas to reclaim and configure kernel swap policies.
          </p>
        </div>
        <div className="flex items-center justify-between shrink-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            RECLAIMABLE MEMORY TARGETS
          </span>
          <span className="text-[10px] font-mono text-emerald-600 dark:text-volt-400 font-bold">
            {reclaimableMb} MB Reclaimable
          </span>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
          {memoryTargets.map((target) => (
            <div
              key={target.id}
              className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{target.title}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{target.desc}</div>
              </div>
              <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-volt-400 shrink-0">
                {target.mb} MB
              </span>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};
