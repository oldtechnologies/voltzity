import React, { useState } from 'react';
import { GlassCard, GlassButton, RamGauge, SunburstChart, SunburstDataNode } from '@voltzity/ui';
import { Zap, Play, Pause, Layers, ShieldCheck } from 'lucide-react';

const demoSunburst: SunburstDataNode = {
  name: 'Storage Root',
  path: '/',
  size_bytes: 120000000000,
  is_directory: true,
  children: [
    {
      name: 'Developer Bloat',
      path: '/Projects',
      size_bytes: 48000000000,
      is_directory: true,
      children: [
        { name: 'node_modules', path: '/node_modules', size_bytes: 24000000000, is_directory: true },
        { name: 'target/debug', path: '/target', size_bytes: 24000000000, is_directory: true },
      ],
    },
    {
      name: 'Caches & Junk',
      path: '/Caches',
      size_bytes: 36000000000,
      is_directory: true,
    },
    {
      name: 'Duplicate Files',
      path: '/Duplicates',
      size_bytes: 36000000000,
      is_directory: true,
    },
  ],
};

export const InteractiveDemoHud: React.FC = () => {
  const [pressure, setPressure] = useState(74);
  const [isPurging, setIsPurging] = useState(false);
  const [isChromeFrozen, setIsChromeFrozen] = useState(false);
  const [discardedTabs, setDiscardedTabs] = useState(8);

  const handlePurge = () => {
    setIsPurging(true);
    setTimeout(() => {
      setPressure(42);
      setIsPurging(false);
    }, 900);
  };

  const handleDiscardTabs = () => {
    setDiscardedTabs((prev) => prev + 4);
    setPressure((prev) => Math.max(prev - 12, 35));
  };

  return (
    <div className="w-full max-w-4xl mx-auto rounded-3xl glass-panel p-6 sm:p-8 shadow-2xl border border-white/10 relative overflow-hidden">
      {/* Specular Top Rim */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-volt-400/50 to-transparent" />

      {/* Demo Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-white/10 gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-volt-400 block mb-1">
            Live In-Browser Simulation
          </span>
          <h3 className="text-xl font-bold text-white">
            Experience Voltzity Liquid Glass HUD
          </h3>
          <p className="text-xs text-slate-400">
            Interact with live memory gauges, process suspension, and radial sunburst charts right here in your browser.
          </p>
        </div>

        <GlassButton variant="volt" size="sm" icon={<Zap className="w-3.5 h-3.5" />} onClick={handlePurge}>
          Test Purge RAM
        </GlassButton>
      </div>

      {/* Grid: RAM Gauge + App Processes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        {/* Left: Gauge */}
        <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white/5 border border-white/5">
          <RamGauge
            pressurePercentage={pressure}
            status={pressure > 85 ? 'Critical' : pressure > 70 ? 'Warning' : 'Normal'}
            totalBytes={17179869184}
            usedBytes={(17179869184 * pressure) / 100}
            activeBytes={8589934592}
            wiredBytes={2576980377}
            compressedBytes={1717986918}
            onPurge={handlePurge}
            isPurging={isPurging}
          />
        </div>

        {/* Right: Apps & Tabs Controls */}
        <div className="space-y-3 flex flex-col justify-center">
          {/* Chrome Process Item */}
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                Google Chrome
                {isChromeFrozen && (
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-400/20 text-cyan-300">
                    HIBERNATED (SIGSTOP)
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400">18 processes • 2.4 GB RAM</div>
            </div>

            <GlassButton
              size="sm"
              variant={isChromeFrozen ? 'volt' : 'secondary'}
              icon={isChromeFrozen ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
              onClick={() => setIsChromeFrozen(!isChromeFrozen)}
            >
              {isChromeFrozen ? 'Wake' : 'Freeze'}
            </GlassButton>
          </div>

          {/* Browser Tab Discard Controller */}
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-400" />
                Browser Tabs ({discardedTabs} unloaded)
              </div>
              <div className="text-[11px] text-slate-400">Preserves tab bar; reloads on click</div>
            </div>

            <GlassButton size="sm" variant="secondary" onClick={handleDiscardTabs}>
              Discard Idle
            </GlassButton>
          </div>

          {/* Mini Sunburst preview */}
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
            <div className="text-xs text-slate-300">
              <span className="font-bold text-white block">Visual Storage Sunburst</span>
              Interactive radial space analyzer
            </div>
            <span className="text-xs font-mono font-bold text-volt-400">120 GB Map</span>
          </div>
        </div>
      </div>
    </div>
  );
};
