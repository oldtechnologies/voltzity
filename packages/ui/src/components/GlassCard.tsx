import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Configuration props for the GlassCard component.
 */
export interface GlassCardProps extends HTMLMotionProps<'div'> {
  /** Optional glow intensity around borders: 'none' | 'subtle' | 'volt'. */
  glow?: 'none' | 'subtle' | 'volt';
  /** Additional custom Tailwind CSS class names. */
  className?: string;
  /** Child elements rendered inside the card. */
  children?: React.ReactNode;
}

/**
 * Liquid Glass container panel featuring specular rim borders and backdrop blur.
 *
 * @param props - Card properties and Framer Motion animation configuration.
 * @returns Animated glassmorphic card element.
 */
export const GlassCard: React.FC<GlassCardProps> = ({
  glow = 'none',
  className,
  children,
  ...motionProps
}) => {
  /** Dynamic border glow styling based on prop */
  const glowStyle = clsx({
    'shadow-none': glow === 'none',
    'shadow-specular dark:shadow-specular': glow === 'subtle',
    'shadow-volt border-volt-400/50': glow === 'volt',
  });

  return (
    <motion.div
      initial={motionProps.initial ?? false}
      animate={motionProps.animate ?? false}
      className={twMerge(
        'glass-panel rounded-2xl p-6 transition-all duration-300 relative overflow-hidden',
        glowStyle,
        className
      )}
      {...motionProps}
    >
      {/* Specular glass rim highlight overlay */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 dark:via-white/10 to-transparent" />
      {children}
    </motion.div>
  );
};
