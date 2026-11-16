import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../theme/ThemeProvider';

/**
 * Health classification of system memory pressure.
 */
export type RamPressureStatus = 'Normal' | 'Warning' | 'Critical' | string;

/**
 * Props for the RamGauge telemetry visualizer.
 */
export interface RamGaugeProps {
  /** Memory / Storage pressure percentage from 0 to 100. */
  pressurePercentage: number;
  /** Pressure status classification or health label. */
  status: RamPressureStatus;
  /** Total system RAM/Storage in bytes. */
  totalBytes: number;
  /** Used system RAM/Storage in bytes. */
  usedBytes: number;
  /** Custom pixel diameter size (e.g. 84 for compact header card). */
  size?: number;
  /** Custom center value string overriding standard percentage. */
  customCenterValue?: string;
  /** Custom center subtitle label overriding status name. */
  customCenterLabel?: string;
  /** Active application memory in bytes. */
  activeBytes?: number;
  /** Wired / Kernel memory in bytes. */
  wiredBytes?: number;
  /** Compressed memory in bytes. */
  compressedBytes?: number;
  /** Reclaimable cache in bytes. */
  reclaimableBytes?: number;
  /** Optional callback triggered when user requests cache purge. */
  onPurge?: () => void;
  /** Whether a purge operation is actively executing. */
  isPurging?: boolean;
}

/** Formats byte sizes into friendly GB representation. */
const formatGb = (bytes: number): string => {
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
};

/**
 * High-performance circular gauge presenting real-time system RAM pressure.
 *
 * @param props - Telemetry values and purge handler.
 * @returns Liquid Glass circular gauge element.
 */
export const RamGauge: React.FC<RamGaugeProps> = ({
  pressurePercentage,
  status,
  totalBytes,
  usedBytes,
  size,
  customCenterValue,
  customCenterLabel,
  activeBytes,
  wiredBytes,
  compressedBytes,
  reclaimableBytes,
  onPurge,
  isPurging = false,
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const isCompact = size !== undefined && size < 120;
  const dimension = size || 192;

  /** SVG circular gauge parameters */
  const radius = isCompact ? 68 : 70;
  const circumference = 2 * Math.PI * radius;
  const clampedPressure = Math.min(Math.max(pressurePercentage, 0), 100);
  const strokeDashoffset = circumference - (clampedPressure / 100) * circumference;

  /** Color based on pressure status and active theme */
  const strokeColor =
    status === 'Critical'
      ? '#f43f5e' // Rose
      : status === 'Warning'
      ? '#f59e0b' // Amber
      : isDark
      ? '#D4FF00' // Electric Volt in dark
      : '#059669'; // High-contrast Electric Emerald in light

  if (isCompact) {
    return (
      <div
        style={{ width: dimension, height: dimension }}
        className="relative flex items-center justify-center shrink-0"
      >
        <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 160 160">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth="14"
            className="text-slate-200 dark:text-slate-800/80"
          />
          <motion.circle
            cx="80"
            cy="80"
            r={radius}
            fill="transparent"
            stroke={strokeColor}
            strokeWidth="14"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            strokeLinecap="round"
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center text-center">
          <span
            className={`font-black tracking-tight text-slate-900 dark:text-white leading-none ${
              (customCenterValue || '').length >= 5 ? 'text-xs' : 'text-[15px]'
            }`}
          >
            {customCenterValue || `${Math.round(clampedPressure)}%`}
          </span>
          {customCenterLabel && (
            <span
              className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded-full mt-1 leading-tight truncate max-w-[70px]"
              style={{
                backgroundColor: isDark ? `${strokeColor}25` : '#ecfdf5',
                color: isDark ? strokeColor : '#047857',
                border: `1px solid ${isDark ? `${strokeColor}40` : '#a7f3d0'}`,
              }}
            >
              {customCenterLabel}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center p-3 w-full">
      {/* Radial SVG Progress Meter */}
      <div className="relative flex items-center justify-center w-48 h-48">
        <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 160 160">
          {/* Background Track Ring */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth="11"
            className="text-slate-200 dark:text-slate-800/80"
          />
          {/* Animated Active Pressure Ring */}
          <motion.circle
            cx="80"
            cy="80"
            r={radius}
            fill="transparent"
            stroke={strokeColor}
            strokeWidth="11"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            strokeLinecap="round"
          />
        </svg>

        {/* Center Readout */}
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {Math.round(clampedPressure)}%
          </span>
          <span
            className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full mt-1.5"
            style={{
              backgroundColor: isDark ? `${strokeColor}25` : '#ecfdf5',
              color: isDark ? strokeColor : '#047857',
              border: `1px solid ${isDark ? `${strokeColor}40` : '#a7f3d0'}`,
            }}
          >
            {status}
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
            {formatGb(usedBytes)} / {formatGb(totalBytes)}
          </span>
        </div>
      </div>

      {/* Memory Category Breakdown Metrics */}
      <div className="grid grid-cols-2 gap-2.5 w-full mt-5 text-xs">
        {activeBytes !== undefined && (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/5">
            <span className="text-slate-600 dark:text-slate-400 flex items-center gap-2 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-volt-400 shrink-0" />
              Active
            </span>
            <span className="font-semibold font-mono text-slate-900 dark:text-slate-100 ml-2">
              {formatGb(activeBytes)}
            </span>
          </div>
        )}
        {wiredBytes !== undefined && (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/5">
            <span className="text-slate-600 dark:text-slate-400 flex items-center gap-2 font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
              Wired
            </span>
            <span className="font-semibold font-mono text-slate-900 dark:text-slate-100 ml-2">
              {formatGb(wiredBytes)}
            </span>
          </div>
        )}
        {compressedBytes !== undefined && (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/5">
            <span className="text-slate-600 dark:text-slate-400 flex items-center gap-2 font-medium">
              <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
              Compressed
            </span>
            <span className="font-semibold font-mono text-slate-900 dark:text-slate-100 ml-2">
              {formatGb(compressedBytes)}
            </span>
          </div>
        )}
        {reclaimableBytes !== undefined && (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/5">
            <span className="text-slate-600 dark:text-slate-400 flex items-center gap-2 font-medium">
              <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
              Reclaimable
            </span>
            <span className="font-semibold font-mono text-slate-900 dark:text-slate-100 ml-2">
              {formatGb(reclaimableBytes)}
            </span>
          </div>
        )}
      </div>

      {/* Manual Quick Purge Button */}
      {onPurge && (
        <button
          onClick={onPurge}
          disabled={isPurging}
          className="mt-5 w-full py-2.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-volt-400 dark:hover:bg-volt-300 dark:text-black dark:shadow-volt disabled:opacity-50 cursor-pointer"
        >
          {isPurging ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Purging Memory...
            </span>
          ) : (
            'Purge RAM Cache'
          )}
        </button>
      )}
    </div>
  );
};
