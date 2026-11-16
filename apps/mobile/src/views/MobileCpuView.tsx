import React, { useState } from 'react';
import { GlassCard, GlassButton } from '@voltzity/ui';
import { Cpu, Zap, Activity, Thermometer, ShieldCheck } from 'lucide-react';

/**
 * Mobile Processor Telemetry & Thermal Diagnostics View.
 * Displays multi-core processor distribution, live utilization percentage,
 * thermal state, clock frequencies, and high-performance profile controls.
 *
 * @returns Mobile CPU vitals and diagnostics component.
 */
export const MobileCpuView: React.FC = () => {
  /** Overall CPU aggregate utilization percentage */
  const [cpuUsage] = useState<number>(24);
  /** Processor core counts (8-core big.LITTLE architecture) */
  const [coreLoads] = useState<number[]>([18, 22, 14, 28, 36, 42, 12, 16]);
  /** Hardware clock speed frequency readout in GHz */
  const [clockFrequencyGhz] = useState<number>(2.85);
  /** Thermal temperature in degrees Celsius */
  const [thermalTempCelsius] = useState<number>(36.2);
  /** Active performance throttling state */
  const [isPerformanceBoost, setIsPerformanceBoost] = useState<boolean>(false);
  /** Action confirmation notification */
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  /**
   * Toggles CPU performance governor profile.
   *
   * @returns void
   */
  const handleTogglePerformanceMode = (): void => {
    setIsPerformanceBoost((prev) => !prev);
    const modeLabel: string = !isPerformanceBoost ? 'High Performance Mode' : 'Balanced Efficiency Mode';
    setActionNotice(`${modeLabel} activated.`);
    setTimeout(() => setActionNotice(null), 2500);
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
            CPU & Processor Vitals
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time multi-core processor telemetry and thermal diagnostics.
          </p>
        </div>

        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border border-emerald-500/20 font-bold shrink-0">
          8 CORES ACTIVE
        </span>
      </div>

      {/* Action Notice Banner */}
      {actionNotice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
          <Zap className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Hero Aggregate Usage Card */}
      <GlassCard glow="volt" className="p-5 flex flex-col items-center text-center">
        <div className="p-4 rounded-3xl bg-emerald-500/15 text-emerald-600 dark:text-volt-400 border border-emerald-500/30 mb-3">
          <Activity className="w-12 h-12" />
        </div>

        <div className="text-4xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
          {cpuUsage}%
        </div>
        <span className="text-xs font-bold text-emerald-600 dark:text-volt-400 mt-1">
          Optimal Load • Dynamic Frequency Scaling Active
        </span>

        <div className="w-full mt-4 pt-4 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div className="text-left">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Clock Frequency</span>
            <span className="text-xs font-bold font-mono text-slate-900 dark:text-white">
              {clockFrequencyGhz} GHz Peak
            </span>
          </div>

          <GlassButton
            size="sm"
            variant={isPerformanceBoost ? 'volt' : 'secondary'}
            className="h-8 text-xs font-bold justify-center"
            onClick={handleTogglePerformanceMode}
          >
            {isPerformanceBoost ? 'Standard Efficiency' : 'Performance Boost'}
          </GlassButton>
        </div>
      </GlassCard>

      {/* Multi-Core Load Distribution */}
      <GlassCard className="p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
            Per-Core Distribution
          </span>
          <span className="text-[10px] font-mono text-slate-400">big.LITTLE Architecture</span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {coreLoads.map((load: number, idx: number) => {
            /** Core label formatted as C1-C8 */
            const coreLabel: string = `C${idx + 1}`;
            return (
              <div
                key={coreLabel}
                className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 flex flex-col items-center"
              >
                <span className="text-[10px] text-slate-400 font-mono">{coreLabel}</span>
                <span className="text-xs font-bold font-mono text-slate-900 dark:text-white my-1">{load}%</span>
                <div className="w-full bg-slate-200 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 dark:bg-volt-400 rounded-full transition-all"
                    style={{ width: `${load}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      {/* 2-Column Hardware Thermal Diagnostics */}
      <div className="grid grid-cols-2 gap-2.5">
        <GlassCard className="p-3 flex flex-col justify-between min-h-[76px]">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Thermal Temp</span>
            <Thermometer className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="mt-1">
            <span className="text-base font-extrabold text-slate-900 dark:text-white block font-mono">
              {thermalTempCelsius} °C
            </span>
            <span className="text-[10px] text-emerald-600 dark:text-volt-400 block font-semibold truncate">
              Normal (No Throttling)
            </span>
          </div>
        </GlassCard>

        <GlassCard className="p-3 flex flex-col justify-between min-h-[76px]">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Governor Profile</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
          </div>
          <div className="mt-1">
            <span className="text-base font-extrabold text-slate-900 dark:text-white block font-mono truncate">
              schedutil
            </span>
            <span className="text-[10px] text-slate-400 block truncate">Kernel Adaptive</span>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
