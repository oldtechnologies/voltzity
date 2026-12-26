import React from 'react';
import { VoltLogo } from '@voltzity/ui';
import { OsDownloadButton } from './OsDownloadButton';

/**
 * Two-column hero matching the OldTech / Sifony / Locution layout spec.
 */
export const HeroSection: React.FC = () => {
  return (
    <section className="py-20 sm:py-24">
      <div className="max-w-[1120px] mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
        <div>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 mb-5">
            v0.0.1 · Open-Core GPLv3
          </span>

          <h1 className="text-[clamp(2.25rem,5vw,3.25rem)] font-bold tracking-[-0.03em] leading-[1.12] text-[#09090b] dark:text-[#fafafa] mb-4">
            Stop slowdowns before they start.
          </h1>

          <p className="text-[1.05rem] leading-[1.65] text-zinc-600 dark:text-zinc-400 max-w-[48ch] mb-7">
            Reclaim gigabytes of RAM and storage in one click, pause battery-draining background apps without losing your work, and keep your devices cool all day.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <OsDownloadButton />
            <a
              href="https://github.com/oldtechnologies/voltzity"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center h-11 min-w-[148px] px-6 rounded-lg text-sm font-medium border border-zinc-950/15 dark:border-white/15 text-[#09090b] dark:text-[#fafafa] hover:bg-zinc-100 dark:hover:bg-[#18181b] hover:border-zinc-950/30 dark:hover:border-white/25 transition-colors whitespace-nowrap"
            >
              View on GitHub
            </a>
          </div>

          <p className="mt-3.5 text-sm text-zinc-500 dark:text-zinc-400">
            macOS, Windows, Linux &amp; Android available now · iOS coming soon
          </p>
        </div>

        <div className="flex justify-center">
          <div className="w-[min(280px,100%)] aspect-square rounded-3xl bg-white dark:bg-[#111113] border border-zinc-950/10 dark:border-white/[0.09] flex items-center justify-center p-10 shadow-sm">
            <VoltLogo size={180} />
          </div>
        </div>
      </div>
    </section>
  );
};
