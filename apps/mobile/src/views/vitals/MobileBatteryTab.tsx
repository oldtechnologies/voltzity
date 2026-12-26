import React from 'react';
import { GlassCard, GlassButton, RamGauge } from '@voltzity/ui';
import { Zap, Shield, Flame } from 'lucide-react';
import type { MobileBatterySnap, ProcessDto } from '../../services/mobileTelemetryService';
import { MobileProcessRow } from './MobileProcessRow';

/** Props for MobileBatteryTab. */
export interface MobileBatteryTabProps {
  /** Normalized battery snapshot. */
  battery: MobileBatterySnap;
  /** Top energy-consuming processes. */
  consumers: ProcessDto[];
  /** Map of paused process PIDs. */
  pausedPids: Record<number, boolean>;
  /** True while optimization action is running. */
  isWorking: boolean;
  /** Triggers memory/power optimization. */
  onOptimize: () => void;
  /** Toggles pause state for a process. */
  onTogglePause: (proc: ProcessDto) => void;
}

/**
 * Mobile Battery & Power tab with fixed Card 1 overview and scrollable Card 2 energy consumers.
 */
export const MobileBatteryTab: React.FC<MobileBatteryTabProps> = ({
  battery,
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
            pressurePercentage={battery.percentage}
            status="Normal"
            totalBytes={100}
            usedBytes={battery.percentage}
            size={78}
            customCenterValue={`${battery.percentage}%`}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Battery & Power
              </h3>
              <span
                className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-bold border shrink-0 ${
                  battery.isCharging
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border-emerald-500/20'
                    : battery.isAcPowered
                    ? 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20'
                    : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-white/10'
                }`}
              >
                {battery.isCharging ? '⚡ CHARGING' : battery.isAcPowered ? 'AC POWER (CHARGED)' : 'ON BATTERY'}
              </span>
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Condition: <strong className="text-emerald-600 dark:text-volt-400 font-mono">{battery.healthPercent}% {battery.condition}</strong>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              Power Source: {battery.isAcPowered ? 'AC Power Adapter' : 'Internal Battery'} • {battery.watts.toFixed(1)}W draw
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
          <span className="text-[10px] text-slate-500 block">Health Condition</span>
          <span className="font-bold font-mono text-slate-900 dark:text-white">
            {battery.healthPercent}% ({battery.condition})
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <span className="text-[10px] text-slate-500 block">Cycle Count</span>
          <span className="font-bold font-mono text-slate-900 dark:text-white">
            {battery.cycleCount} <span className="text-[10px] text-slate-400 font-normal">/ 1000</span>
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <span className="text-[10px] text-slate-500 block">Power Draw</span>
          <span className="font-bold font-mono text-slate-900 dark:text-white">{battery.watts.toFixed(1)} W</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <span className="text-[10px] text-slate-500 block">Temperature</span>
          <span className="font-bold font-mono text-emerald-600 dark:text-volt-400">{battery.tempCelsius.toFixed(1)} °C</span>
        </div>
      </div>
    </GlassCard>

    <GlassCard className="p-4 flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
      <div className="pb-2 border-b border-slate-200 dark:border-white/10 shrink-0">
        <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400" />
          Battery Longevity Policies & Energy Controls
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Protect lithium chemistry from aging and optimize power-hungry apps.
        </p>
      </div>

      <div className="flex items-center justify-between shrink-0">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 text-rose-500" />
          High Energy Impact Applications
        </h4>
        <span className="text-[10px] text-slate-400">Live Energy Rating</span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
        {consumers.map((proc) => {
          const cpuVal = Number(proc.total_cpu_percentage.toFixed(1));
          const impact = cpuVal > 10 ? 'High' : cpuVal > 3 ? 'Medium' : 'Low';
          const watts = Math.max(0.1, cpuVal * 0.25).toFixed(1);
          const isPaused = Boolean(pausedPids[proc.primary_pid]);
          const badgeClassName = isPaused
            ? 'bg-slate-200 dark:bg-white/10 text-slate-500'
            : impact === 'High'
            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
            : impact === 'Medium'
            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';

          return (
            <MobileProcessRow
              key={`${proc.app_name}-${proc.primary_pid}`}
              proc={proc}
              badgeLabel={isPaused ? 'PAUSED' : impact}
              badgeClassName={badgeClassName}
              subtitle={`${cpuVal}% CPU • ~${watts}W Draw`}
              isPaused={isPaused}
              onTogglePause={onTogglePause}
            />
          );
        })}
        {consumers.length === 0 && (
          <div className="text-center py-4 text-xs text-slate-400">
            No active background energy consumers exposed by OS sandbox.
          </div>
        )}
      </div>
    </GlassCard>
  </div>
);
