import React, { useState } from 'react';
import { GlassCard, GlassButton } from '@voltzity/ui';
import { Check, Crown } from 'lucide-react';

/**
 * Subscription pricing section matching Voltzity Free vs Pro ($0.99/mo or $9.99/yr).
 *
 * @returns Free and Pro comparison cards with monthly/yearly billing toggle.
 */
export const PricingTable: React.FC = () => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  return (
    <section id="pricing" className="py-20 px-4 relative">
      <div className="text-center max-w-xl mx-auto mb-10">
        <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-600 dark:text-volt-400 block mb-2">
          Simple Pricing
        </span>
        <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          Free for Everyday Cleanup. $0.99/mo for Auto Pilot.
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
          All Vitals and Cleanup tools stay free forever. Upgrade to Pro only if you want hands-free automation and Mobile Sync.
        </p>

        {/* Monthly / Yearly Toggle */}
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-white/5 border border-slate-300/80 dark:border-white/10 mt-6">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`w-48 justify-center inline-flex items-center px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              billingCycle === 'monthly'
                ? 'bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Monthly ($0.99/mo)
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('yearly')}
            className={`w-48 justify-center inline-flex items-center px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              billingCycle === 'yearly'
                ? 'bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Yearly ($9.99/yr • Save 16%)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {/* Free Tier */}
        <GlassCard className="p-8 flex flex-col justify-between border-slate-200 dark:border-white/10">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Free</h3>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                FOREVER FREE
              </span>
            </div>
            <div className="text-3xl font-extrabold text-slate-900 dark:text-white mb-4">
              $0 <span className="text-xs font-normal text-slate-500">/ forever</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-6">
              Full manual control over Battery, CPU, Memory, Network, Apps, and Storage cleanup.
            </p>

            <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
              {[
                'Full Vitals dashboard (Battery, CPU, Memory, Network)',
                '1-click Memory relief and inactive cache cleanup',
                'Pause, Resume, and Hibernate running apps',
                'Safe Storage & App leftover cleaner (moves to Trash)',
                'Visual Sunburst storage breakdown',
                'Light, Dark, and System themes on Desktop & Mobile',
              ].map((feat) => (
                <li key={feat} className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <GlassButton
            variant="secondary"
            className="w-full mt-8"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            Download Free
          </GlassButton>
        </GlassCard>

        {/* Pro Tier */}
        <GlassCard glow="volt" className="p-8 flex flex-col justify-between relative overflow-hidden border-emerald-500/30 dark:border-volt-400/30">
          <div className="absolute top-0 right-0 px-4 py-1 bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 font-black text-[10px] uppercase tracking-wider rounded-bl-xl shadow-sm dark:shadow-volt">
            PRO AUTOMATION
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Crown className="w-5 h-5 text-emerald-600 dark:text-volt-400 fill-current" />
                Voltzity Pro
              </h3>
            </div>
            <div className="text-3xl font-extrabold text-emerald-600 dark:text-volt-400 mb-4">
              {billingCycle === 'monthly' ? '$0.99' : '$9.99'}{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                {billingCycle === 'monthly' ? '/ month' : '/ year (save 16%)'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-6">
              Hands-free Auto Pilot rules, Global App Sleep Policy, and Mobile Sync remote control.
            </p>

            <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
              {[
                'Everything included in Free',
                'Auto Pilot rules for Battery, Memory, Apps, and Storage',
                'Global App Sleep Policy (Smart 15m / Aggressive / Never)',
                'Scheduled background cleanup & memory protection',
                'Mobile Sync: monitor and optimize over local Wi-Fi',
                'Cancel anytime directly in app Settings',
              ].map((feat) => (
                <li key={feat} className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-volt-400 shrink-0" />
                  <span className="font-medium text-slate-900 dark:text-white">{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <GlassButton
            variant="volt"
            className="w-full mt-8"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            {billingCycle === 'monthly' ? 'Start Pro ($0.99/mo)' : 'Start Pro ($9.99/yr)'}
          </GlassButton>
        </GlassCard>
      </div>
    </section>
  );
};
