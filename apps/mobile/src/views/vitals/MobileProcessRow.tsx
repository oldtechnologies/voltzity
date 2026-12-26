import React from 'react';
import { Pause, Play } from 'lucide-react';
import type { ProcessDto } from '../../services/mobileTelemetryService';

/** Props for MobileProcessRow. */
export interface MobileProcessRowProps {
  /** Process telemetry entry. */
  proc: ProcessDto;
  /** Left-side pill label (e.g., "High", "12.4%", or "PAUSED"). */
  badgeLabel: string;
  /** Tailwind color classes for the left badge. */
  badgeClassName: string;
  /** Subtitle line below app name. */
  subtitle: string;
  /** Whether the process is currently paused. */
  isPaused: boolean;
  /** Pause/Resume click handler. */
  onTogglePause: (proc: ProcessDto) => void;
}

/**
 * Reusable process row with uniform badge and Pause/Resume button
 * used by MobileBatteryTab and MobileCpuTab.
 */
export const MobileProcessRow: React.FC<MobileProcessRowProps> = ({
  proc,
  badgeLabel,
  badgeClassName,
  subtitle,
  isPaused,
  onTogglePause,
}) => (
  <div
    className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
      isPaused
        ? 'border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.03] opacity-80'
        : 'border-slate-200/90 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03]'
    }`}
  >
    <div className="flex items-center gap-2.5 min-w-0">
      <div className={`w-16 py-1.5 text-center rounded-lg font-mono text-[10px] font-bold shrink-0 ${badgeClassName}`}>
        {badgeLabel}
      </div>
      <div className="min-w-0">
        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
          <span className="truncate">{proc.app_name}</span>
          <span className="font-mono text-[10px] text-slate-400 shrink-0">PID {proc.primary_pid}</span>
        </div>
        <div className="text-[10px] font-mono text-slate-500">{subtitle}</div>
      </div>
    </div>
    <button
      type="button"
      onClick={() => onTogglePause(proc)}
      className={`w-24 justify-center px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm shrink-0 ${
        isPaused
          ? 'border border-slate-300 dark:border-white/20 bg-slate-200 hover:bg-slate-300 dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200'
          : 'bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950'
      }`}
    >
      {isPaused ? (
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
);
