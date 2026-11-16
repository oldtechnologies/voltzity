import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Visual styling variants for the GlassButton.
 */
export type ButtonVariant = 'volt' | 'primary' | 'secondary' | 'danger' | 'ghost';

/**
 * Props for the GlassButton component.
 */
export interface GlassButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  /** Visual variant theme. */
  variant?: ButtonVariant;
  /** Size variant: 'sm' | 'md' | 'lg'. */
  size?: 'sm' | 'md' | 'lg';
  /** Optional icon rendered before label. */
  icon?: React.ReactNode;
  /** Button content. */
  children: React.ReactNode;
  /** Additional custom class names. */
  className?: string;
}

/**
 * Spring-animated tactile button styled with Liquid Glass aesthetics.
 *
 * @param props - Component configuration.
 * @returns Animated button component.
 */
export const GlassButton: React.FC<GlassButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  className,
  disabled,
  ...motionProps
}) => {
  /** Variant specific class map */
  const variantClasses = clsx({
    // Signature Electric Volt (High contrast Emerald in light, Electric Volt in dark)
    'bg-emerald-600 text-white font-semibold shadow-sm hover:bg-emerald-700 active:bg-emerald-800 dark:bg-volt-400 dark:text-obsidian-950 dark:shadow-volt dark:hover:bg-volt-300 dark:active:bg-volt-500':
      variant === 'volt',
    // Frosted Glass Primary
    'bg-white hover:bg-slate-100 text-slate-900 border border-slate-200 shadow-sm dark:bg-white/10 dark:text-white dark:border-white/10 dark:hover:bg-white/15':
      variant === 'primary',
    // Muted Secondary
    'bg-slate-200 hover:bg-slate-300 text-slate-800 border border-slate-300/80 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:border-white/10':
      variant === 'secondary',
    // Danger Red
    'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 hover:bg-red-500/20':
      variant === 'danger',
    // Ghost
    'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/5':
      variant === 'ghost',
  });

  /** Size specific dimensions */
  const sizeClasses = clsx({
    'px-3 py-1.5 text-xs rounded-lg gap-1.5': size === 'sm',
    'px-4 py-2 text-sm rounded-xl gap-2': size === 'md',
    'px-6 py-3 text-base rounded-2xl gap-2.5': size === 'lg',
  });

  return (
    <motion.button
      disabled={disabled}
      className={twMerge(
        'inline-flex items-center justify-center font-medium transition-colors select-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        variantClasses,
        sizeClasses,
        className
      )}
      {...motionProps}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </motion.button>
  );
};
