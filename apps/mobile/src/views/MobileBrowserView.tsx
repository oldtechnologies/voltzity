import React, { useState } from 'react';
import { GlassCard, GlassButton } from '@voltzity/ui';
import { Compass, Globe, CheckCircle2, Zap } from 'lucide-react';

/**
 * Mobile Browser Extension & Cache Manager (Categorized under MISC).
 * Suspends inactive mobile browser tabs and purges WebView / mobile browser caches.
 *
 * @returns Mobile browser management view.
 */
export const MobileBrowserView: React.FC = () => {
  /** Connected mobile browsers */
  const [browsers, setBrowsers] = useState<Record<string, boolean>>({
    'Google Chrome': true,
    'Samsung Internet': false,
    'Mozilla Firefox': false,
    'Microsoft Edge': false,
    'Brave Browser': false,
  });

  /** Number of inactive background browser tabs discarded */
  const [suspendedTabs, setSuspendedTabs] = useState<number>(12);
  /** Reclaimed memory in Megabytes */
  const [savedMemoryMb, setSavedMemoryMb] = useState<number>(840);
  /** Whether cache purge is in progress */
  const [isPurging, setIsPurging] = useState<boolean>(false);
  /** Notification alert */
  const [notice, setNotice] = useState<string | null>(null);

  /**
   * Suspends inactive background mobile browser tabs.
   *
   * @returns void
   */
  const handleSuspendTabs = (): void => {
    setIsPurging(true);
    setTimeout(() => {
      setSuspendedTabs((prev: number) => prev + 5);
      setSavedMemoryMb((prev: number) => prev + 340);
      setIsPurging(false);
      setNotice('Suspended 5 background tabs! Freed 340 MB mobile RAM.');
      setTimeout(() => setNotice(null), 3000);
    }, 800);
  };

  /**
   * Toggles browser companion hook active state.
   *
   * @param name - Browser display name.
   * @returns void
   */
  const toggleBrowser = (name: string): void => {
    setBrowsers((prev: Record<string, boolean>) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  /** Count of connected mobile browsers */
  const connectedCount: number = Object.values(browsers).filter(Boolean).length;

  return (
    <div className="space-y-4 pb-20">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Compass className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
            Browser Bridge & Cache
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Hibernate dormant mobile tabs and trim WebView storage.
          </p>
        </div>

        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border border-emerald-500/20 font-bold shrink-0">
          {connectedCount} CONNECTED
        </span>
      </div>

      {/* Notice Banner */}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Savings Hero Card */}
      <GlassCard glow="volt" className="p-4 flex items-center justify-between">
        <div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block uppercase font-mono">
            Tab Memory Reclaimed
          </span>
          <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">
            {savedMemoryMb} MB
          </span>
          <span className="text-[11px] text-slate-400 block">{suspendedTabs} tabs hibernated</span>
        </div>

        <GlassButton
          size="sm"
          variant="volt"
          className="h-8 text-xs font-bold justify-center cursor-pointer"
          icon={<Zap className={`w-3.5 h-3.5 ${isPurging ? 'animate-spin' : ''}`} />}
          onClick={handleSuspendTabs}
          disabled={isPurging}
        >
          {isPurging ? 'Suspending...' : 'Hibernate Tabs'}
        </GlassButton>
      </GlassCard>

      {/* Installed Browsers List */}
      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
          Mobile Browsers
        </span>

        {Object.entries(browsers).map(([name, isConnected]: [string, boolean]) => (
          <GlassCard key={name} className="p-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300">
                <Globe className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">{name}</span>
                <span className="text-[10px] text-slate-400 block font-mono">
                  {isConnected ? 'Tab suspension active' : 'Not linked'}
                </span>
              </div>
            </div>

            <GlassButton
              size="sm"
              variant={isConnected ? 'secondary' : 'volt'}
              className="h-7 text-[11px] font-bold"
              onClick={() => toggleBrowser(name)}
            >
              {isConnected ? 'Disable' : 'Enable'}
            </GlassButton>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
