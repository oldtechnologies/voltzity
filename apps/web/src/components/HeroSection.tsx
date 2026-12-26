import React from 'react';
import { OsDownloadButton } from './OsDownloadButton';

/**
 * Hero landing section focused on the primary user outcome and download action.
 *
 * @returns Hero section with headline, concise value proposition, and OS download CTA.
 */
export const HeroSection: React.FC = () => {
  return (
    <section className="relative pt-36 pb-20 px-4 max-w-4xl mx-auto text-center flex flex-col items-center">
      {/* Subtle ambient glow */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[32rem] h-[20rem] bg-emerald-500/10 dark:bg-volt-400/10 rounded-full blur-3xl pointer-events-none" />

      {/* Catchy Headline */}
      <h1 className="text-4xl sm:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.08]">
        Stop Slowdowns Before They Start.{' '}
        <span className="text-emerald-600 dark:text-volt-400">Save Battery & Space.</span>
      </h1>

      {/* Subhead */}
      <p className="mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
        Reclaim gigabytes of RAM and storage in one click, pause battery-draining background apps without losing your work, and keep your devices cool all day.
      </p>

      {/* Primary Download CTA */}
      <div className="mt-8 flex items-center justify-center">
        <OsDownloadButton />
      </div>
    </section>
  );
};
