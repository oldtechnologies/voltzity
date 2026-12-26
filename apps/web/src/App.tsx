import React from 'react';
import { HeroSection } from './components/HeroSection';
import { PricingTable } from './components/PricingTable';
import { GlassCard, useTheme, VoltLogo } from '@voltzity/ui';
import { Sun, Moon, Monitor, Activity, Trash2, Bot } from 'lucide-react';

/** Core product pillar metadata rendered in the Features section. */
const PRODUCT_PILLARS = [
  {
    title: 'Vitals (Free)',
    description:
      'Track Battery health, CPU load, Memory pressure, and Network speed. Pause or resume power-hungry apps in one click.',
    icon: Activity,
    iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    border: 'border-slate-200 dark:border-white/10',
  },
  {
    title: 'Cleanup (Free)',
    description:
      'Hibernate idle background apps, inspect disk usage visually, and move safe-to-remove caches to Trash without breaking apps.',
    icon: Trash2,
    iconBg: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
    border: 'border-slate-200 dark:border-white/10',
  },
  {
    title: 'Auto Pilot & Sync (Pro)',
    description:
      'Set automatic battery, memory, and Global App Sleep rules, and monitor or control your computer from your phone over Wi-Fi.',
    icon: Bot,
    iconBg: 'bg-emerald-500/15 dark:bg-volt-400/15 text-emerald-600 dark:text-volt-400',
    border: 'border-emerald-500/30 dark:border-volt-400/25',
  },
] as const;

/**
 * Root Voltzity web landing page component.
 *
 * @returns Full-page landing layout with hero, features, pricing, and footer.
 */
export const App: React.FC = () => {
  const { theme, resolvedTheme, setTheme } = useTheme();

  /** Cycles theme preference: system -> light -> dark -> system. */
  const handleCycleTheme = () => {
    const next = theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system';
    setTheme(next);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#06080a] text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-white dark:selection:bg-volt-400 dark:selection:text-black transition-colors">
      {/* Top Navigation */}
      <header className="fixed top-0 inset-x-0 z-50 px-6 py-4 bg-white/80 dark:bg-black/50 backdrop-blur-xl border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <VoltLogo size={32} withGlow />
          <span className="font-extrabold text-base tracking-wider text-slate-900 dark:text-white">VOLTZITY</span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600 dark:text-slate-400">
          <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors">Features</a>
          <a href="#pricing" className="hover:text-slate-900 dark:hover:text-white transition-colors">Pricing</a>
        </nav>

        <button
          type="button"
          onClick={handleCycleTheme}
          className="w-24 justify-center px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer capitalize"
          title={`Theme: ${theme} (resolved: ${resolvedTheme})`}
        >
          {theme === 'system' ? (
            <Monitor className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
          ) : resolvedTheme === 'dark' ? (
            <Sun className="w-3.5 h-3.5 text-volt-400" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-emerald-600" />
          )}
          <span>{theme}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <HeroSection />

        {/* Core Product Pillars */}
        <section id="features" className="py-12 px-4 max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-600 dark:text-volt-400 block mb-2">
              Features
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Same Simple Controls Across Desktop & Mobile
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PRODUCT_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <GlassCard key={pillar.title} className={`p-6 ${pillar.border} space-y-3`}>
                  <div className={`w-10 h-10 rounded-xl ${pillar.iconBg} flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{pillar.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {pillar.description}
                  </p>
                </GlassCard>
              );
            })}
          </div>
        </section>

        <PricingTable />
      </main>

      {/* Single Clean Footer */}
      <footer className="py-10 border-t border-slate-200 dark:border-white/10 text-center text-xs text-slate-500">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>© 2026 Voltzity (voltzity.com). All rights reserved.</div>
          <div className="flex items-center gap-5">
            <a href="https://github.com/oldtechnologies/voltzity" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 dark:hover:text-white transition-colors">GitHub</a>
            <a href="https://github.com/oldtechnologies/voltzity/releases" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 dark:hover:text-white transition-colors">Releases</a>
            <a href="/privacy.html" className="hover:text-slate-900 dark:hover:text-white transition-colors">Privacy</a>
            <a href="/terms.html" className="hover:text-slate-900 dark:hover:text-white transition-colors">Terms</a>
            <a href="#pricing" className="hover:text-slate-900 dark:hover:text-white transition-colors">Pro</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
