import React, { useState } from 'react';
import { Check } from 'lucide-react';

/**
 * Subscription pricing section matching the OldTech / Sifony / Locution card & button spec.
 */
export const PricingTable: React.FC = () => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  return (
    <section id="pricing" className="py-12 pb-20">
      <div className="max-w-[1120px] mx-auto px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.025em] mb-2">
              Pricing
            </h2>
            <p className="text-[0.95rem] text-zinc-600 dark:text-zinc-400 max-w-[54ch]">
              All Vitals and Cleanup tools stay free forever. Upgrade to Pro only for hands-free automation and Mobile Sync.
            </p>
          </div>

          {/* Monthly / Yearly Toggle */}
          <div className="inline-flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-[#18181b] border border-zinc-950/10 dark:border-white/[0.09] w-fit shrink-0">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                billingCycle === 'monthly'
                  ? 'bg-[#09090b] text-[#fafafa] dark:bg-[#fafafa] dark:text-[#09090b]'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa]'
              }`}
            >
              Monthly ($0.99)
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                billingCycle === 'yearly'
                  ? 'bg-[#09090b] text-[#fafafa] dark:bg-[#fafafa] dark:text-[#09090b]'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa]'
              }`}
            >
              Yearly ($9.99 · -16%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Free Tier */}
          <div className="rounded-xl p-6 bg-white dark:bg-[#111113] border border-zinc-950/10 dark:border-white/[0.09] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold">Free</h3>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-[#18181b] border border-zinc-950/10 dark:border-white/[0.09] text-zinc-600 dark:text-zinc-400">
                  GPLv3
                </span>
              </div>
              <div className="text-3xl font-bold tracking-[-0.03em] mb-2">
                $0 <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">/ forever</span>
              </div>
              <p className="text-[0.9375rem] text-zinc-600 dark:text-zinc-400 mb-6">
                Full manual control over Battery, CPU, Memory, Network, Apps, and Storage cleanup.
              </p>

              <ul className="space-y-2.5 text-[0.9375rem] text-zinc-600 dark:text-zinc-400">
                {[
                  'Full Vitals dashboard (Battery, CPU, Memory, Network)',
                  '1-click Memory relief and inactive cache cleanup',
                  'Pause, Resume, and Hibernate running apps',
                  'Safe Storage & App leftover cleaner (moves to Trash)',
                  'Visual Sunburst storage breakdown',
                  'Light, Dark, and System themes on Desktop & Mobile',
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 mt-1 text-[#09090b] dark:text-[#fafafa] shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="mt-8 w-full h-11 rounded-lg text-sm font-medium border border-zinc-950/15 dark:border-white/15 text-[#09090b] dark:text-[#fafafa] hover:bg-zinc-100 dark:hover:bg-[#18181b] hover:border-zinc-950/30 dark:hover:border-white/25 transition-colors cursor-pointer"
            >
              Download Free
            </button>
          </div>

          {/* Pro Tier */}
          <div className="rounded-xl p-6 bg-white dark:bg-[#111113] border border-zinc-950/25 dark:border-white/20 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold">Voltzity Pro</h3>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300">
                  Automation
                </span>
              </div>
              <div className="text-3xl font-bold tracking-[-0.03em] mb-2">
                {billingCycle === 'monthly' ? '$0.99' : '$9.99'}{' '}
                <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                  {billingCycle === 'monthly' ? '/ month' : '/ year (save 16%)'}
                </span>
              </div>
              <p className="text-[0.9375rem] text-zinc-600 dark:text-zinc-400 mb-6">
                Hands-free Auto Pilot rules, Global App Sleep Policy, and Mobile Sync remote control.
              </p>

              <ul className="space-y-2.5 text-[0.9375rem] text-zinc-600 dark:text-zinc-400">
                {[
                  'Everything included in Free',
                  'Auto Pilot rules for Battery, Memory, Apps, and Storage',
                  'Global App Sleep Policy (Smart 15m / Aggressive / Never)',
                  'Scheduled background cleanup & memory protection',
                  'Mobile Sync: monitor and optimize over local Wi-Fi',
                  'Cancel anytime directly in app Settings',
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 mt-1 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="text-[#09090b] dark:text-[#fafafa]">{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="mt-8 w-full h-11 rounded-lg text-sm font-medium bg-[#09090b] text-[#fafafa] dark:bg-[#fafafa] dark:text-[#09090b] hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              {billingCycle === 'monthly' ? 'Start Pro ($0.99/mo)' : 'Start Pro ($9.99/yr)'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
