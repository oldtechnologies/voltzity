import React, { useState } from 'react';
import { GlassCard, GlassButton, RamGauge } from '@voltzity/ui';
import { Layers, Globe, Shield, CheckCircle2, RefreshCw, Compass } from 'lucide-react';

/**
 * Connect Browsers view to manage native browser tab hibernation extensions.
 *
 * @returns Master Connect Browsers view.
 */
export const BrowserBridgeView: React.FC = () => {
  const [installedBrowsers, setInstalledBrowsers] = useState<Record<string, boolean>>({
    Safari: true,
    'Google Chrome': false,
    'Brave Browser': false,
    Arc: false,
    'Microsoft Edge': false,
    'Mozilla Firefox': false,
  });

  const [discardedTabs, setDiscardedTabs] = useState(14);
  const [savedMemoryMb, setSavedMemoryMb] = useState(1480);
  const [isDiscarding, setIsDiscarding] = useState(false);

  const connectBrowser = (name: string) => {
    setInstalledBrowsers((prev) => ({ ...prev, [name]: true }));
  };

  const handleManualDiscard = () => {
    setIsDiscarding(true);
    setTimeout(() => {
      setDiscardedTabs((prev) => prev + 6);
      setSavedMemoryMb((prev) => prev + 620);
      setIsDiscarding(false);
    }, 1000);
  };

  const connectedCount = Object.values(installedBrowsers).filter(Boolean).length;

  return (
    <div className="flex flex-col h-full min-h-0 space-y-4">
      {/* 1. Browser Bridge Telemetry Overview Card (Pinned Top) */}
      <GlassCard className="p-4 md:p-5 shrink-0">
        <div className="flex flex-col gap-3.5">
          {/* Tier 1: Circular Gauge, Multi-Line Info & Action Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            {/* Left: Spiral Circular Browser Tab Gauge + Title, Status Tag & Description */}
            <div className="flex items-center gap-3.5 min-w-0">
              <RamGauge
                pressurePercentage={62}
                status="Normal"
                totalBytes={100}
                usedBytes={62}
                size={84}
                customCenterValue="62%"
              />
              <div className="min-w-0 flex flex-col justify-center">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    Browser Bridge
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20 shrink-0">
                    NATIVE EXTENSIONS
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Saved: <strong className="text-emerald-600 dark:text-volt-400 font-mono text-sm">{(savedMemoryMb / 1024).toFixed(2)} GB</strong> ({discardedTabs} tabs)
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1 sm:line-clamp-2">
                  Safely put inactive background tabs to sleep across all desktop browsers.
                </p>
              </div>
            </div>

            {/* Right: Primary Action Button */}
            <div className="flex items-center shrink-0 justify-end">
              <GlassButton
                variant="volt"
                size="sm"
                className="w-40 h-9 justify-center text-center font-bold"
                icon={<RefreshCw className={`w-3.5 h-3.5 ${isDiscarding ? 'animate-spin' : ''}`} />}
                onClick={handleManualDiscard}
                disabled={isDiscarding}
              >
                {isDiscarding ? 'Sleeping...' : 'Sleep Idle'}
              </GlassButton>
            </div>
          </div>

          {/* Tier 2: 4-Column Metric Grid Spanning Full Card Width */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs">
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Sleeping Tabs</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {discardedTabs} Tabs
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Memory Saved</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {(savedMemoryMb / 1024).toFixed(2)} GB
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Connected</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {connectedCount} of 6 Browsers
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Safety Guard</span>
              <span className="font-bold text-emerald-600 dark:text-volt-400 text-xs font-mono block">
                Active & Enforced
              </span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 2. Detailed Connected Browsers & Safety Settings Card (Internal Scroll Container) */}
      <GlassCard className="flex-1 min-h-0 flex flex-col p-4 md:p-5 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10 shrink-0">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
              Connected Browsers ({connectedCount}/6)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Link desktop browsers so Voltzity can safely put background tabs to sleep and recover memory.
            </p>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto smooth-scroll-container space-y-4 pr-1.5 mt-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(installedBrowsers).map(([browser, connected]) => (
              <div
                key={browser}
                className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/90 dark:border-white/10"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {browser === 'Safari' ? (
                    <Compass className="w-4 h-4 text-sky-500 shrink-0" />
                  ) : (
                    <Layers className="w-4 h-4 text-emerald-500 dark:text-volt-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                      {browser}
                    </span>
                    {browser === 'Safari' && (
                      <span className="text-[10px] text-slate-400 block truncate">Native macOS Extension</span>
                    )}
                  </div>
                </div>

                {connected ? (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold shrink-0">
                    <CheckCircle2 className="w-4 h-4" /> Connected
                  </span>
                ) : (
                  <GlassButton size="sm" variant="secondary" className="h-8 shrink-0" onClick={() => connectBrowser(browser)}>
                    Connect
                  </GlassButton>
                )}
              </div>
            ))}
          </div>

          {/* Safety Guardrails */}
          <div className="pt-2">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 mb-2.5">
              <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Safety Guardrails
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs text-slate-600 dark:text-slate-400">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/90 dark:border-white/10">
                <span className="font-bold text-slate-900 dark:text-white block mb-0.5 text-[11px]">Playing Media</span>
                Tabs currently playing audio or video are never touched.
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/90 dark:border-white/10">
                <span className="font-bold text-slate-900 dark:text-white block mb-0.5 text-[11px]">Pinned Tabs</span>
                Pinned tabs stay protected in full active memory.
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/90 dark:border-white/10">
                <span className="font-bold text-slate-900 dark:text-white block mb-0.5 text-[11px]">Unsaved Form Data</span>
                Active input forms are kept alive to prevent data loss.
              </div>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};
