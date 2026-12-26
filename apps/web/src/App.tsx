import React from 'react';
import { HeroSection } from './components/HeroSection';
import { PricingTable } from './components/PricingTable';
import { useTheme, VoltLogo } from '@voltzity/ui';
import { Sun, Moon, Monitor, Activity, Trash2, Bot } from 'lucide-react';

/** Core product pillar metadata rendered in the Features section. */
const PRODUCT_PILLARS = [
  {
    title: 'Vitals (Free)',
    description:
      'Track Battery health, CPU load, Memory pressure, and Network speed. Pause or resume power-hungry apps in one click.',
    icon: Activity,
  },
  {
    title: 'Cleanup (Free)',
    description:
      'Hibernate idle background apps, inspect disk usage visually, and move safe-to-remove caches to Trash without breaking apps.',
    icon: Trash2,
  },
  {
    title: 'Auto Pilot & Sync (Pro)',
    description:
      'Set automatic battery, memory, and Global App Sleep rules, and monitor or control your computer from your phone over Wi-Fi.',
    icon: Bot,
  },
] as const;

const THEME_LABELS = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
} as const;

/**
 * Root Voltzity web landing page aligned with the OldTech / Sifony / Locution design system.
 */
export const App: React.FC = () => {
  const { theme, setTheme } = useTheme();

  /** Cycles theme preference: system -> light -> dark -> system. */
  const handleCycleTheme = () => {
    const next = theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system';
    setTheme(next);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b] text-[#09090b] dark:text-[#fafafa] font-sans antialiased transition-colors">
      {/* Header (OldTech spec: 64px sticky, max-w-1120px, px-6, hairline divider) */}
      <header className="sticky top-0 z-50 h-16 w-full bg-[#fafafa]/85 dark:bg-[#09090b]/85 backdrop-blur-md border-b border-zinc-950/10 dark:border-white/[0.09]">
        <div className="max-w-[1120px] mx-auto px-6 h-full flex items-center justify-between gap-4">
          <a
            href="/"
            className="inline-flex items-center gap-3 text-[1.0625rem] font-bold tracking-[-0.025em] text-[#09090b] dark:text-[#fafafa] whitespace-nowrap"
          >
            <VoltLogo size={28} />
            <span>Voltzity</span>
          </a>

          <div className="flex items-center gap-4 shrink-0">
            <nav className="hidden sm:flex items-center gap-1" aria-label="Primary">
              <a
                href="#features"
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] hover:bg-zinc-100 dark:hover:bg-[#18181b] transition-colors"
              >
                Features
              </a>
              <a
                href="#pricing"
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] hover:bg-zinc-100 dark:hover:bg-[#18181b] transition-colors"
              >
                Pricing
              </a>
              <a
                href="https://github.com/oldtechnologies/voltzity/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] hover:bg-zinc-100 dark:hover:bg-[#18181b] transition-colors"
              >
                Releases
              </a>
            </nav>

            <button
              type="button"
              onClick={handleCycleTheme}
              aria-label={`Theme: ${THEME_LABELS[theme]}. Click to switch theme.`}
              title={`Theme: ${THEME_LABELS[theme]}`}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-zinc-950/10 dark:border-white/[0.09] bg-white dark:bg-[#111113] text-[#09090b] dark:text-[#fafafa] hover:border-zinc-950/25 dark:hover:border-white/20 hover:bg-zinc-100 dark:hover:bg-[#18181b] transition-colors cursor-pointer shrink-0"
            >
              {theme === 'light' ? (
                <Sun className="w-[18px] h-[18px]" />
              ) : theme === 'dark' ? (
                <Moon className="w-[18px] h-[18px]" />
              ) : (
                <Monitor className="w-[18px] h-[18px]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <HeroSection />

        {/* Core Product Pillars (OldTech/Sifony section & card spacing) */}
        <section id="features" className="py-12">
          <div className="max-w-[1120px] mx-auto px-6">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] mb-2">
              Features
            </h2>
            <p className="text-[0.95rem] text-zinc-600 dark:text-zinc-400 mb-8 max-w-[60ch]">
              Same simple controls across Desktop and Mobile — safe by default with strict system whitelists and OS Trash recovery.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {PRODUCT_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-xl p-6 bg-white dark:bg-[#111113] border border-zinc-950/10 dark:border-white/[0.09] transition-colors hover:bg-zinc-50 dark:hover:bg-[#18181b] hover:border-zinc-950/20 dark:hover:border-white/20"
                  >
                    <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-[#18181b] border border-zinc-950/10 dark:border-white/[0.09] flex items-center justify-center mb-4">
                      <Icon className="w-[18px] h-[18px] text-[#09090b] dark:text-[#fafafa]" />
                    </div>
                    <h3 className="text-base font-semibold mb-1.5">{pillar.title}</h3>
                    <p className="text-[0.9375rem] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <PricingTable />
      </main>

      {/* Footer (Sifony 4-column layout + Locution centered copyright) */}
      <footer className="border-t border-zinc-950/10 dark:border-white/[0.09] bg-[#fafafa] dark:bg-[#09090b]">
        <div className="max-w-[1120px] mx-auto px-6 pt-16 pb-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.8fr_1fr_1fr_1fr] gap-12">
            {/* Brand column */}
            <div className="flex flex-col gap-4">
              <a
                href="/"
                className="inline-flex items-center gap-2.5 text-base font-bold tracking-[-0.02em] text-[#09090b] dark:text-[#fafafa] w-fit"
              >
                <VoltLogo size={24} />
                <span>Voltzity</span>
              </a>
              <p className="text-[0.9375rem] leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-[290px]">
                Cross-platform system optimizer for memory hibernation, battery health, and safe storage cleanup. Built by{' '}
                <a
                  href="https://oldtechnologies.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-700 dark:text-amber-400 hover:underline"
                >
                  Old Technologies
                </a>
                .
              </p>
              <div className="flex flex-wrap gap-2 mt-1">
                <a
                  href="https://github.com/oldtechnologies/voltzity"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  title="GitHub"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-zinc-950/10 dark:border-white/[0.09] bg-white dark:bg-[#111113] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] hover:border-zinc-950/25 dark:hover:border-white/20 transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.02c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.34-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.63-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Product */}
            <div>
              <h4 className="mb-4 text-[0.8125rem] font-semibold tracking-[0.06em] uppercase text-[#09090b] dark:text-[#fafafa]">
                Product
              </h4>
              <a href="/" className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors">
                Home
              </a>
              <a href="#features" className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors">
                Features
              </a>
              <a href="#pricing" className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors">
                Pricing
              </a>
              <a
                href="https://github.com/oldtechnologies/voltzity/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors"
              >
                Releases
              </a>
            </div>

            {/* Community */}
            <div>
              <h4 className="mb-4 text-[0.8125rem] font-semibold tracking-[0.06em] uppercase text-[#09090b] dark:text-[#fafafa]">
                Community
              </h4>
              <a
                href="https://github.com/oldtechnologies/voltzity"
                target="_blank"
                rel="noopener noreferrer"
                className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors"
              >
                GitHub
              </a>
              <a
                href="https://github.com/oldtechnologies/voltzity/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors"
              >
                Bug Reports
              </a>
              <a
                href="https://github.com/oldtechnologies/voltzity/blob/master/CONTRIBUTING.md"
                target="_blank"
                rel="noopener noreferrer"
                className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors"
              >
                Contributing
              </a>
              <a
                href="https://github.com/oldtechnologies/voltzity/blob/master/SECURITY.md"
                target="_blank"
                rel="noopener noreferrer"
                className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors"
              >
                Security
              </a>
            </div>

            {/* Legal & Company */}
            <div>
              <h4 className="mb-4 text-[0.8125rem] font-semibold tracking-[0.06em] uppercase text-[#09090b] dark:text-[#fafafa]">
                Legal &amp; Company
              </h4>
              <a
                href="https://oldtechnologies.com"
                target="_blank"
                rel="noopener noreferrer"
                className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors"
              >
                Old Technologies
              </a>
              <a href="/privacy.html" className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors">
                Privacy Policy
              </a>
              <a href="/terms.html" className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors">
                Terms of Service
              </a>
              <a href="/delete-account.html" className="block py-1 text-[0.9375rem] text-zinc-600 dark:text-zinc-400 hover:text-[#09090b] dark:hover:text-[#fafafa] w-fit transition-colors">
                Delete Account
              </a>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-zinc-950/10 dark:border-white/[0.09] text-center text-sm text-zinc-500 dark:text-zinc-400">
            &copy; {new Date().getFullYear()} Old Technologies. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
