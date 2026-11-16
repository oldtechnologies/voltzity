import React from 'react';
import { motion } from 'framer-motion';

/**
 * Health or connectivity status states.
 */
export type SystemStatusType = 'online' | 'optimizing' | 'warning' | 'critical' | 'idle';

/**
 * Props for the StatusIndicator component.
 */
export interface StatusIndicatorProps {
  /** Current status state. */
  status: SystemStatusType;
  /** Optional custom text label. */
  label?: string;
  /** Size of the indicator dot in pixels. */
  dotSize?: number;
}

/** Color mappings for status types with light & dark compatibility */
const STATUS_COLORS: Record<SystemStatusType, { bg: string; dot: string }> = {
  online: { bg: 'bg-emerald-500/20 dark:bg-volt-400/20', dot: 'bg-emerald-500 dark:bg-volt-400' },
  optimizing: { bg: 'bg-cyan-500/20', dot: 'bg-cyan-500' },
  warning: { bg: 'bg-amber-500/20', dot: 'bg-amber-500' },
  critical: { bg: 'bg-rose-500/20', dot: 'bg-rose-500' },
  idle: { bg: 'bg-slate-400/20', dot: 'bg-slate-400' },
};

/**
 * Live pulsing telemetry status indicator.
 *
 * @param props - Status configuration properties.
 * @returns Status dot with pulsing ripple animation.
 */
export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  label,
  dotSize = 8,
}) => {
  const colors = STATUS_COLORS[status] || STATUS_COLORS.online;

  return (
    <div className="inline-flex items-center gap-2 select-none">
      <div className="relative flex items-center justify-center" style={{ width: dotSize, height: dotSize }}>
        <motion.span
          className={`absolute rounded-full opacity-75 ${colors.bg}`}
          style={{ width: dotSize * 2, height: dotSize * 2 }}
          animate={{
            scale: [1, 1.8, 1],
            opacity: [0.6, 0, 0.6],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
        <span
          className={`relative rounded-full ${colors.dot}`}
          style={{ width: dotSize, height: dotSize }}
        />
      </div>
      {label && (
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
        </span>
      )}
    </div>
  );
};
