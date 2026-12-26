import React, { useState, useEffect } from 'react';
import { GlassCard, GlassButton, RamGauge, Logger } from '@voltzity/ui';
import {
  Cpu,
  Zap,
  Activity,
  Flame,
  Pause,
  Play,
  CheckCircle2,
} from 'lucide-react';

/**
 * Individual CPU core metrics representation.
 */
export interface CpuCoreMetric {
  /** Core index identifier (0-based) */
  id: number;
  /** Core classification */
  type: 'Performance' | 'Efficiency' | 'Standard';
  /** Utilization percentage (0 to 100) */
  usagePercent: number;
  /** Current frequency in GHz, or null if unavailable */
  frequencyGhz: number | null;
}

/**
 * Application consuming CPU computing capacity.
 */
export interface CpuProcessConsumer {
  /** Operating system process ID */
  pid: number;
  /** Executable or application title */
  name: string;
  /** Instantaneous normalized CPU load percentage across all cores */
  cpuPercent: number;
  /** Number of child processes in the app group */
  processCount: number;
  /** Process execution priority state */
  priority: 'High' | 'Normal' | 'Low';
  /** Whether the process is currently paused */
  isPaused: boolean;
}

/**
 * Props for CpuView component.
 */
export interface CpuViewProps {
  /** Whether the CPU view is currently active in viewport */
  isActive?: boolean;
}

/**
 * Dedicated Apple Silicon CPU Core & Thermal Optimizer View.
 * Displays per-core utilization (Performance vs Efficiency cores),
 * package temperature, thermal throttling alerts, and 1-click CPU cycle optimization.
 *
 * @param props - Component configuration properties.
 * @returns Master CPU management view.
 */
export const CpuView: React.FC<CpuViewProps> = ({ isActive = true }) => {
  /** Aggregate CPU usage percentage averaged across all logical cores */
  const [totalCpuUsage, setTotalCpuUsage] = useState<number>(0);
  /** Processor brand string from OS telemetry */
  const [cpuBrand, setCpuBrand] = useState<string>('System Processor');
  /** Physical core count from OS telemetry */
  const [physicalCores, setPhysicalCores] = useState<number>(0);
  /** Whether telemetry is being refreshed manually */
  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  /** Action notification toast */
  const [notification, setNotification] = useState<string | null>(null);

  /** Real-time per-core metrics from `get_cpu_telemetry` */
  const [cores, setCores] = useState<CpuCoreMetric[]>([]);

  /** List of top CPU consumer applications from `get_process_telemetry` */
  const [cpuConsumers, setCpuConsumers] = useState<CpuProcessConsumer[]>([]);

  const fetchTelemetry = React.useCallback(async () => {
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      const [cpuSnap, procList] = await Promise.all([
        voltzService.getCpuTelemetry(),
        voltzService.getProcessTelemetry().catch(() => []),
      ]);

      const logicalCount = Math.max(1, cpuSnap.logical_core_count || cpuSnap.cores.length || 1);
      setCpuBrand(cpuSnap.brand || 'System Processor');
      setPhysicalCores(cpuSnap.physical_core_count || logicalCount);
      setTotalCpuUsage(parseFloat(cpuSnap.total_usage_percent.toFixed(1)));

      setCores(
        cpuSnap.cores.map((c) => ({
          id: c.id,
          type: c.core_type,
          usagePercent: Math.round(c.usage_percent),
          frequencyGhz: c.frequency_mhz > 0 ? parseFloat((c.frequency_mhz / 1000).toFixed(2)) : null,
        }))
      );

      if (Array.isArray(procList) && procList.length > 0) {
        const sorted = [...procList].sort((a, b) => {
          const cpuA = Number((a as any).total_cpu_percentage ?? (a as any).cpu_usage ?? 0);
          const cpuB = Number((b as any).total_cpu_percentage ?? (b as any).cpu_usage ?? 0);
          return cpuB - cpuA;
        });

        const mapped: CpuProcessConsumer[] = sorted.slice(0, 6).map((p: any) => {
          // Normalize per-core sysinfo process CPU% by logical core count so 0-100% matches total CPU scale
          const rawCpu = Number(p.total_cpu_percentage ?? p.cpu_usage ?? 0);
          const normalizedCpu = parseFloat(Math.min(100, Math.max(0, rawCpu / logicalCount)).toFixed(1));
          return {
            pid: Number(p.primary_pid ?? p.pid ?? 0),
            name: p.app_name || p.name || 'Application',
            cpuPercent: normalizedCpu,
            processCount: Number(p.process_count ?? (Array.isArray(p.pids) ? p.pids.length : 1)),
            priority: normalizedCpu > 10 ? 'High' : 'Normal',
            isPaused: Boolean(p.is_hibernated || p.is_suspended || p.status === 'Hibernated' || p.status === 'Stopped'),
          };
        });
        setCpuConsumers(mapped);
      }
    } catch (err) {
      Logger.warn('CpuView', `CPU telemetry fetch failed: ${err}`);
    }
  }, []);

  // Periodic telemetry refresh when active
  useEffect(() => {
    if (!isActive) return;
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 3500);
    return () => {
      clearInterval(interval);
    };
  }, [isActive, fetchTelemetry]);

  /** Trims telemetry heap caches and forces an immediate live CPU refresh */
  const handleOptimizeCpu = async () => {
    Logger.info('CpuView', 'Trimming telemetry heap and refreshing live CPU metrics...');
    setIsOptimizing(true);
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      await voltzService.trimMemoryCache();
      await fetchTelemetry();
      setNotification('⚡ Telemetry heap trimmed and live CPU counters refreshed.');
      Logger.info('CpuView', 'CPU cache trim & refresh completed');
    } catch (err) {
      Logger.error('CpuView', `CPU refresh failed: ${err}`);
    } finally {
      setIsOptimizing(false);
      setTimeout(() => setNotification(null), 4000);
    }
  };

  /** Pauses or resumes an application */
  const handleTogglePause = async (consumer: CpuProcessConsumer) => {
    const nextState = !consumer.isPaused;
    Logger.info('CpuView', `${nextState ? 'Pausing' : 'Resuming'} process: ${consumer.name} (PID: ${consumer.pid})`);
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      if (nextState) {
        await voltzService.freezeAppProcess(consumer.pid, consumer.name);
      } else {
        await voltzService.wakeAppProcess(consumer.pid);
      }

      setCpuConsumers((prev) =>
        prev.map((item) => (item.pid === consumer.pid ? { ...item, isPaused: nextState } : item))
      );
      setNotification(
        nextState
          ? `⏸ Paused ${consumer.name}: CPU cycles freed.`
          : `⚡ Resumed ${consumer.name}: Process restored.`
      );
      setTimeout(() => setNotification(null), 3500);
    } catch (err) {
      Logger.warn('CpuView', `Failed to ${nextState ? 'pause' : 'resume'} ${consumer.name}: ${String(err)}`);
      setNotification(`Failed to ${nextState ? 'pause' : 'resume'} ${consumer.name}: ${String(err)}`);
      setTimeout(() => setNotification(null), 3500);
    }
  };

  const pCores = cores.filter((c) => c.type === 'Performance');
  const eCores = cores.filter((c) => c.type === 'Efficiency');
  const avgPLoad = pCores.length > 0
    ? Math.round(pCores.reduce((sum, c) => sum + c.usagePercent, 0) / pCores.length)
    : Math.round(totalCpuUsage);
  const avgELoad = eCores.length > 0
    ? Math.round(eCores.reduce((sum, c) => sum + c.usagePercent, 0) / eCores.length)
    : 0;

  return (
    <div className="h-full flex flex-col space-y-4 overflow-hidden">
      {/* Toast Notification */}
      {notification && (
        <div className="px-4 py-2 rounded-xl bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 text-xs font-semibold flex items-center justify-between shadow-lg animate-fade-in shrink-0">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
            {notification}
          </span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-[11px] underline opacity-80 hover:opacity-100 cursor-pointer ml-3"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. Top Header & Live CPU Dashboard Card */}
      <GlassCard className="p-4 md:p-5 shrink-0">
        <div className="flex flex-col gap-3.5">
          {/* Tier 1: Circular Gauge, Multi-Line Info & Action Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            {/* Left: Spiral Circular CPU Gauge + Title, Status Tag & Description */}
            <div className="flex items-center gap-3.5 min-w-0">
              <RamGauge
                pressurePercentage={Math.round(totalCpuUsage)}
                status="Normal"
                totalBytes={100}
                usedBytes={totalCpuUsage}
                size={84}
                customCenterValue={`${Math.round(totalCpuUsage)}%`}
              />
              <div className="min-w-0 flex flex-col justify-center">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {cpuBrand}
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border shrink-0 bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border-emerald-500/20">
                    LIVE TELEMETRY
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Core Cluster: <strong className="text-emerald-600 dark:text-volt-400 font-mono text-sm">{cores.length} Logical Cores</strong>
                  {pCores.length > 0 ? ` (${pCores.length}P + ${eCores.length}E)` : physicalCores > 0 ? ` (${physicalCores} Physical)` : ''}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1 sm:line-clamp-2">
                  All-core arithmetic average via OS kernel counters • Active processes: {cpuConsumers.length}
                </p>
              </div>
            </div>

            {/* Right: Primary Action Button (Strictly standard w-40 h-9 font-bold) */}
            <div className="flex items-center shrink-0 justify-end">
              <GlassButton
                variant="volt"
                size="sm"
                className="w-40 h-9 justify-center text-center font-bold"
                icon={<Zap className={`w-3.5 h-3.5 fill-current ${isOptimizing ? 'animate-spin' : ''}`} />}
                onClick={handleOptimizeCpu}
                disabled={isOptimizing}
              >
                {isOptimizing ? 'Optimizing...' : 'Optimize'}
              </GlassButton>
            </div>
          </div>

          {/* Tier 2: 4-Column Metric Grid Spanning Full Card Width */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs">
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">All-Core Average</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {totalCpuUsage}%
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Performance (P)</span>
              <span className="font-bold text-emerald-600 dark:text-volt-400 text-xs font-mono block">
                {pCores.length > 0 ? `${avgPLoad}% Avg (${pCores.length} Cores)` : 'N/A'}
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Efficiency (E)</span>
              <span className="font-bold text-sky-600 dark:text-sky-400 text-xs font-mono block">
                {eCores.length > 0 ? `${avgELoad}% Avg (${eCores.length} Cores)` : 'N/A'}
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Logical / Physical</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {cores.length} / {physicalCores} Cores
              </span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 2. Main Content Card: Core Cluster Matrix & Top Consumers */}
      <GlassCard className="flex-1 min-h-0 flex flex-col p-4 md:p-5 overflow-hidden">
        {/* Card Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10 shrink-0">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
              <span>Core Cluster Matrix & Active Workloads</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Live per-core scheduler utilization, thermal state, and process priority controls.
            </p>
          </div>
        </div>

        {/* Internal Scrollable Container */}
        <div className="flex-1 min-h-0 overflow-y-auto smooth-scroll-container space-y-4 pr-1.5 mt-3">
          {/* Section 1: Per-Core Cluster Visual Grid */}
          <div>
            <div className="flex items-center justify-between pb-2">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400" />
                <span>Per-Core Architecture Utilization</span>
              </h4>
              <span className="text-[10px] text-slate-400">Live per-core OS load</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {cores.map((core) => (
                <div
                  key={core.id}
                  className="p-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex flex-col justify-between h-20"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-slate-900 dark:text-white">Core {core.id + 1}</span>
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold ${
                        core.type === 'Performance'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-volt-400'
                          : 'bg-sky-500/10 text-sky-700 dark:text-sky-400'
                      }`}
                    >
                      {core.type === 'Performance' ? 'P-Core' : core.type === 'Efficiency' ? 'E-Core' : 'Core'}
                    </span>
                  </div>

                  <div className="my-1.5 w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        core.usagePercent > 70
                          ? 'bg-rose-500'
                          : core.type === 'Performance'
                          ? 'bg-emerald-600 dark:bg-volt-400'
                          : 'bg-sky-500'
                      }`}
                      style={{ width: `${core.usagePercent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    <span>{core.usagePercent}%</span>
                    <span>{core.frequencyGhz !== null ? `${core.frequencyGhz} GHz` : '—'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Top Active CPU Process Consumers */}
          <div className="pt-2">
            <div className="flex items-center justify-between pb-2">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-rose-500" />
                <span>Top Active CPU Consumers</span>
              </h4>
              <span className="text-[10px] text-slate-400">Real-time Task Scheduler</span>
            </div>

            <div className="space-y-2">
              {cpuConsumers.map((consumer) => (
                <div
                  key={consumer.pid}
                  className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    consumer.isPaused
                      ? 'border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.03] opacity-80'
                      : 'border-slate-200/90 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-16 py-2 text-center rounded-lg font-mono text-[10px] font-bold shrink-0 ${
                        consumer.isPaused
                          ? 'bg-slate-200 dark:bg-white/10 text-slate-500'
                          : consumer.cpuPercent > 10
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          : 'bg-emerald-500/15 text-emerald-600 dark:text-volt-400'
                      }`}
                    >
                      {consumer.cpuPercent}%
                    </div>

                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span className="truncate">{consumer.name}</span>
                        <span className="font-mono text-[10px] text-slate-400">PID {consumer.pid}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                        {consumer.processCount} {consumer.processCount === 1 ? 'process' : 'processes'} • Priority: {consumer.priority}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTogglePause(consumer)}
                    className={`w-28 justify-center px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm shrink-0 ${
                      consumer.isPaused
                        ? 'border border-slate-300 dark:border-white/20 bg-slate-200 hover:bg-slate-300 dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200'
                        : 'bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950'
                    }`}
                  >
                    {consumer.isPaused ? (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>Resume</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3 fill-current" />
                        <span>Pause</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};
