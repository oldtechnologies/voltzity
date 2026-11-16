import React from 'react';
import { GlassCard, GlassButton, TierBadge, LicenseTier } from '@voltzity/ui';
import { Crown, Sparkles, Check, Zap, Shield } from 'lucide-react';

/**
 * Props for SubscriptionView.
 */
export interface SubscriptionViewProps {
  /** User's license tier. */
  tier: LicenseTier;
  /** Role string. */
  role: 'free' | 'pro' | 'developer' | 'admin';
  /** Callback to trigger upgrade modal or subscription flow. */
  onOpenUpgradeModal?: () => void;
  /** Callback to upgrade directly to pro. */
  onUpgradeToPro?: () => void;
}

/**
 * Subscription management view presenting plan details, feature comparison,
 * and $0.99/month billing options in plain, friendly language.
 *
 * @param props - Entitlement state and upgrade handlers.
 * @returns Complete Subscription page component.
 */
export const SubscriptionView: React.FC<SubscriptionViewProps> = ({
  tier,
  role,
  onOpenUpgradeModal,
}) => {
  const isProActive = tier === 'Pro' || role === 'pro' || role === 'developer' || role === 'admin';

  const proFeatures = [
    { title: 'Smart Auto-Pilot Rules', desc: 'Background triggers pause heavy apps automatically when memory is full.' },
    { title: 'Project Cache Cleaner', desc: 'One-click deep clean of node_modules, Rust target directories, and build caches.' },
    { title: 'Phone Remote Sync', desc: 'Monitor your Mac and free up memory from your phone over your secure local Wi-Fi.' },
    { title: 'Automatic Tab Hibernation', desc: 'Puts idle browser tabs to sleep after 15 minutes to save battery and RAM.' },
    { title: 'Priority Updates & Support', desc: 'Instant access to new performance engines and optimizations.' },
  ];

  const freeFeatures = [
    { title: 'Manual Memory Purge', desc: 'Instant 1-click RAM cache release via macOS kernel purge.' },
    { title: 'App Freezing / Unfreezing', desc: 'Safely pause background memory hogs like Chrome and Slack.' },
    { title: 'Basic Storage Inspection', desc: 'Visual overview of your primary disk usage and system caches.' },
  ];

  return (
    <div className="space-y-6 pb-20">
      {/* Current Subscription Status Header */}
      <GlassCard className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-500 fill-current" />
              Subscription & Plan Details
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Manage your plan, check unlocked features, and review simple billing options.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <TierBadge tier={tier} showDemoToggle={false} onUpgrade={onOpenUpgradeModal} />
            {!isProActive && onOpenUpgradeModal && (
              <GlassButton variant="volt" size="sm" onClick={onOpenUpgradeModal}>
                Upgrade ($0.99/mo)
              </GlassButton>
            )}
          </div>
        </div>

        {/* Current Plan Card */}
        <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className={`p-2.5 rounded-xl ${
              isProActive
                ? 'bg-amber-500/15 text-amber-500'
                : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
            }`}>
              {isProActive ? <Sparkles className="w-6 h-6" /> : <Shield className="w-6 h-6" />}
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{isProActive ? 'Voltzity Pro Member' : 'Voltzity Free Plan'}</span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-volt-400 font-bold">
                  {role}
                </span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isProActive
                  ? 'All features unlocked: Auto-Pilot rules, project cleaners, and phone remote sync.'
                  : 'Basic memory and process controls unlocked. Upgrade to Pro to activate automation.'}
              </div>
            </div>
          </div>

          {isProActive ? (
            <div className="text-right shrink-0">
              <span className="text-xs font-semibold text-emerald-600 dark:text-volt-400 flex items-center gap-1">
                <Check className="w-4 h-4 stroke-[3]" /> Auto-Renews Active
              </span>
              <span className="text-[10px] text-slate-400">Cancel anytime in 1 click</span>
            </div>
          ) : (
            <button
              onClick={onOpenUpgradeModal}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 text-xs font-bold transition-all shadow-md shrink-0 cursor-pointer"
            >
              Get Pro for $0.99/month
            </button>
          )}
        </div>
      </GlassCard>

      {/* Plan Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Free Plan Card */}
        <GlassCard className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">Free Plan</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Essential system controls</p>
              </div>
              <div className="text-right">
                <div className="text-xl font-black text-slate-900 dark:text-white">$0</div>
                <div className="text-[10px] text-slate-400">Free forever</div>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {freeFeatures.map((feat, idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <div className="p-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-volt-400 mt-0.5">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">{feat.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{feat.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10">
            <div className="text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
              {!isProActive ? 'Currently active plan' : 'Included in your account'}
            </div>
          </div>
        </GlassCard>

        {/* Pro Plan Card */}
        <GlassCard className="p-6 border-2 border-emerald-500/40 dark:border-volt-400/50 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 bg-emerald-600 dark:bg-volt-400 text-white dark:text-obsidian-950 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-bl-xl shadow-sm">
            POPULAR
          </div>

          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>Voltzity Pro</span>
                  <Crown className="w-4 h-4 text-amber-500 fill-current" />
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Total automated optimization</p>
              </div>
              <div className="text-right">
                <div className="text-xl font-black text-slate-900 dark:text-white">$0.99</div>
                <div className="text-[10px] text-slate-400">per month (or $9.99/year)</div>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {proFeatures.map((feat, idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <div className="p-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-volt-400 mt-0.5">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">{feat.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{feat.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10">
            {isProActive ? (
              <div className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-white/10 text-center text-xs font-bold text-emerald-600 dark:text-volt-400 flex items-center justify-center gap-1.5">
                <Check className="w-4 h-4 stroke-[3]" /> Pro Plan Active
              </div>
            ) : (
              <button
                onClick={onOpenUpgradeModal}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 fill-current" /> Upgrade to Pro for $0.99/mo
              </button>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Guarantee & Worldwide Notice */}
      <GlassCard className="p-4 bg-slate-50/70 dark:bg-white/[0.02] text-center">
        <p className="text-xs text-slate-600 dark:text-slate-400">
          🔒 <strong>100% Risk-Free Guarantee:</strong> Try Voltzity Pro with zero commitment. Cancel anytime in one click. All major worldwide payment methods accepted securely via Stripe.
        </p>
      </GlassCard>
    </div>
  );
};
