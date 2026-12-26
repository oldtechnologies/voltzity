import React from 'react';
import { GlassCard, GlassButton, RamGauge } from '@voltzity/ui';
import { Cpu, Zap, Activity } from 'lucide-react';
import type { CpuSnap, ProcessDto } from '../../services/mobileTelemetryService';
import { MobileProcessRow } from './MobileProcessRow';

/** Props for MobileCpuTab. */
export interface MobileCpuTabProps {
  /** CPU telemetry snapshot. */
  cpu: CpuSnap | null;
  /** Total active OS process count. */
  processCount: number;
  /** Top CPU-consuming processes. */
  consumers: ProcessDto[];
  /** Map of paused process PIDs. */
  pausedPids: Record<number, boolean>;
  /** True while optimization action is running. */
  isWorking: boolean;
  /** Triggers CPU thread optimization. */
  onOptimize: () => void;
  /** Toggles pause state for a process. */
  onTogglePause: (proc: ProcessDto) => void;
}

/**
 * Mobile CPU tab with fixed Card 1 overview and scrollable Card 2 core matrix & consumers.
 */
export const MobileCpuTab: React.FC<MobileCpuTabProps> = ({
  cpu,
  processCount,
  consumers,
  pausedPids,
  isWorking,
  onOptimize,
  onTogglePause,
}) => (
  <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
    <GlassCard className="p-5 space-y-4 shrink-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3.5 min-w-0">
          <RamGauge
            pressurePercentage={Math.round(cpu?.total_usage_percent ?? 0)}
            status="Normal"
            totalBytes={100}
            usedBytes={cpu?.total_usage_percent ?? 0}
            size={78}
            customCenterValue={`${(cpu?.total_usage_percent ?? 0).toFixed(1)}%`}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {cpu?.brand && cpu.brand !== 'Unknown CPU' ? cpu.brand : 'ARM64 Processor'}
              </h3>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded-full font-bold border shrink-0 bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border-emerald-500/20">
                LIVE TELEMETRY
              </span>
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Core Cluster: <strong className="text-emerald-600 dark:text-volt-400 font-mono">{cpu?.logical_core_count ?? 0} Logical Cores</strong>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              All-core arithmetic average via OS kernel counters • Active Processes: {processCount}
            </p>
          </div>
        </div>
        <GlassButton
          size="sm"
          variant="volt"
          className="w-28 justify-center shrink-0"
          disabled={isWorking}
          icon={<Zap className="w-3.5 h-3.5 fill-current" />}
          onClick={onOptimize}
        >
          {isWorking ? 'Optimizing...' : 'Optimize'}
        </GlassButton>
      </div>

      <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80 dark:border-white/10 text-xs">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <span className="text-[10px] text-slate-500 block">All-Core Load</span>
          <span className="font-bold font-mono text-slate-900 dark:text-white">
            {(cpu?.total_usage_percent ?? 0).toFixed(1)}%
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <span className="text-[10px] text-slate-500 block">Performance (P)</span>
          <span className="font-bold font-mono text-slate-900 dark:text-white">
            {cpu?.performance_core_count ?? 0} Cores
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <span className="text-[10px] text-slate-500 block">Efficiency (E)</span>
          <span className="font-bold font-mono text-slate-900 dark:text-white">
            {cpu?.efficiency_core_count ?? 0} Cores
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <span className="text-[10px] text-slate-500 block">Logical / Physical</span>
          <span className="font-bold font-mono text-emerald-600 dark:text-volt-400">
            {cpu?.logical_core_count ?? 0} / {cpu?.physical_core_count ?? 0}
          </span>
        </div>
      </div>
    </GlassCard>

    <GlassCard className="p-4 flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
      <div className="pb-2 border-b border-slate-200 dark:border-white/10 shrink-0">
        <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400" />
          Core Cluster Matrix & Active Workloads
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Per-core clock utilization and highest-CPU applications.
        </p>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            Per-Core Architecture Utilization
          </h4>
          <span className="text-[10px] text-slate-400">Live per-core OS load</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(cpu?.cores ?? []).map((core) => (
            <div
              key={core.id}
              className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-1.5"
            >
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-slate-500">Core {core.id}</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {core.usage_percent.toFixed(0)}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 dark:bg-volt-400 transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, core.usage_percent))}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400" />
            Top Active CPU Consumers
          </h4>
          <span className="text-[10px] text-slate-400">Real-time Task Scheduler</span>
        </div>
        <div className="space-y-2">
          {consumers.map((proc) => {
            const isPaused = Boolean(pausedPids[proc.primary_pid]);
            return (
              <MobileProcessRow
                key={`${proc.app_name}-${proc.primary_pid}`}
                proc={proc}
                badgeLabel={isPaused ? 'PAUSED' : `${proc.total_cpu_percentage.toFixed(1)}%`}
                badgeClassName="bg-emerald-500/15 text-emerald-600 dark:text-volt-400"
                subtitle={`${proc.process_count} threads • ${(proc.total_memory_bytes / (1024 * 1024)).toFixed(0)} MB RAM`}
                isPaused={isPaused}
                onTogglePause={onTogglePause}
              />
            );
          })}
        </div>
      </div>
    </GlassCard>
  </div>
);
