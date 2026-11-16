import React from 'react';
import { Crown, Sparkles } from 'lucide-react';

/**
 * Entitlement license tier.
 */
export type LicenseTier = 'Free' | 'Pro';

/**
 * Props for TierBadge component.
 */
export interface TierBadgeProps {
  /** Active user tier: 'Free' | 'Pro'. */
  tier: LicenseTier;
  /** Optional callback to trigger upgrade flow. */
  onUpgrade?: () => void;
  /** Optional callback to toggle developer demo override. */
  onToggleDemo?: () => void;
  /** Whether to show developer demo toggle button. */
  showDemoToggle?: boolean;
}

/**
 * Free vs. Pro entitlement badge and feature-gate status indicator.
 *
 * @param props - Component configuration properties.
 * @returns Tier badge element with optional upgrade button.
 */
export const TierBadge: React.FC<TierBadgeProps> = ({
  tier,
  onUpgrade,
  onToggleDemo,
  showDemoToggle = false,
}) => {
  /** Whether the active tier represents Pro entitlement */
  const isPro: boolean = tier === 'Pro';
  /** Whether the badge functions as an interactive upgrade trigger */
  const isInteractive: boolean = !isPro && typeof onUpgrade === 'function';

  return (
    <div className="inline-flex items-center gap-2 select-none">
      <div
        onClick={isInteractive ? onUpgrade : undefined}
        className={`h-8 inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold tracking-wide transition-colors shadow-sm ${
          isInteractive
            ? 'cursor-pointer hover:bg-slate-300 dark:hover:bg-white/15 hover:border-emerald-500'
            : 'cursor-default'
        } ${
          isPro
            ? 'bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 dark:shadow-volt'
            : 'bg-slate-200 text-slate-800 dark:bg-white/10 dark:text-slate-200 border border-slate-300/80 dark:border-white/10'
        }`}
        title={isInteractive ? 'Click to view Pro Plan ($0.99/mo)' : isPro ? 'Voltzity Pro Active' : 'Voltzity Free Tier'}
      >
        {isPro ? (
          <Crown className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Sparkles className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
        )}
        <span>{tier.toUpperCase()}</span>
      </div>

      {showDemoToggle && onToggleDemo && (
        <button
          onClick={onToggleDemo}
          className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200/80 hover:bg-slate-300 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white border border-slate-300/80 dark:border-white/10 transition-colors"
          title="Toggle developer demo state"
        >
          Toggle Demo ({isPro ? 'Pro Active' : 'Free Active'})
        </button>
      )}
    </div>
  );
};
