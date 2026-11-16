import React from 'react';
import { GlassCard, GlassButton } from '@voltzity/ui';
import { Check, Sparkles, Crown } from 'lucide-react';

export const PricingTable: React.FC = () => {
  return (
    <section id="pricing" className="py-20 relative">
      <div className="text-center max-w-xl mx-auto mb-12">
        <span className="text-[10px] font-mono uppercase tracking-widest text-volt-400 block mb-2">
          Transparent Pricing
        </span>
        <h2 className="text-3xl font-extrabold text-white">
          Powerful for Everyone. Automatic for Pros.
        </h2>
        <p className="text-sm text-slate-400 mt-2">
          No subscriptions required. Free forever with manual controls, or unlock full automation.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {/* Free Tier */}
        <GlassCard className="p-8 flex flex-col justify-between border-white/10">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white">Free Community</h3>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-white/10 text-slate-300">
                FOREVER FREE
              </span>
            </div>
            <div className="text-3xl font-extrabold text-white mb-4">
              $0 <span className="text-xs font-normal text-slate-500">/ forever</span>
            </div>
            <p className="text-xs text-slate-400 mb-6">
              Complete manual optimization toolset with zero limits or artificial throttles.
            </p>

            <ul className="space-y-3 text-xs text-slate-300">
              {[
                'Manual 1-click RAM working-set purge',
                'Manual browser tab unloading (Chrome, Brave, Arc, Edge, Firefox)',
                'Core system & application junk cleaner',
                'Interactive visual Sunburst storage map',
                'Live system tray / menu bar popover HUD',
                'Light, Dark, and System Liquid Glass themes',
              ].map((feat) => (
                <li key={feat} className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <GlassButton variant="secondary" className="w-full mt-8" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            Download Free
          </GlassButton>
        </GlassCard>

        {/* Pro Tier */}
        <GlassCard glow="volt" className="p-8 flex flex-col justify-between relative overflow-hidden border-volt-400/30">
          <div className="absolute top-0 right-0 px-4 py-1 bg-volt-400 text-obsidian-950 font-black text-[10px] uppercase tracking-wider rounded-bl-xl shadow-volt">
            POPULAR
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Crown className="w-5 h-5 text-volt-400 fill-current" />
                Voltzity Pro
              </h3>
            </div>
            <div className="text-3xl font-extrabold text-volt-400 mb-4">
              $39 <span className="text-xs font-normal text-slate-400">one-time lifetime license</span>
            </div>
            <p className="text-xs text-slate-400 mb-6">
              Hands-free automation, developer bloat cleaning, and mobile remote control.
            </p>

            <ul className="space-y-3 text-xs text-slate-300">
              {[
                'Everything included in Free',
                'Smart Auto-Pilot background rules (RAM threshold & idle triggers)',
                'Developer Bloat Cleaner (stale node_modules, target, DerivedData)',
                'Smart App Uninstaller with leftover preference/cache cleaner',
                'Local Wi-Fi (LAN) Remote Sync with Mobile companion',
                'Automated background tab hibernation via MV3 extension',
                'Lifetime updates & GitHub Releases auto-updater',
              ].map((feat) => (
                <li key={feat} className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-volt-400 shrink-0" />
                  <span className="font-medium text-white">{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <GlassButton variant="volt" className="w-full mt-8">
            Get Lifetime Pro License
          </GlassButton>
        </GlassCard>
      </div>
    </section>
  );
};
