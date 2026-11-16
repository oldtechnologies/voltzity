import React from 'react';
import { OsDownloadButton } from './OsDownloadButton';
import { GlassButton } from '@voltzity/ui';
import { Sparkles, Cpu, Layers, HardDrive, Smartphone, ShieldCheck } from 'lucide-react';

export const HeroSection: React.FC = () => {
  return (
    <section className="relative pt-32 pb-20 px-4 max-w-5xl mx-auto text-center flex flex-col items-center">
      {/* Glow highlight orb */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-volt-400/10 rounded-full blur-3xl pointer-events-none" />

      {/* Pill Badge */}
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass-pill text-xs font-semibold text-volt-400 mb-6 border border-volt-400/30 shadow-volt">
        <Sparkles className="w-3.5 h-3.5" />
        <span>Powered by Rust & Tauri v2 — 0.0% Idle CPU Overhead</span>
      </div>

      {/* Hero Headline */}
      <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-tight max-w-4xl">
        Next-Gen Memory Hibernation & System Optimization.
      </h1>

      {/* Subhead */}
      <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl leading-relaxed">
        Freeze background apps with OS-level <code className="text-volt-400 font-mono">SIGSTOP</code>, safely discard idle browser tabs, clean gigabytes of developer bloat, and control your PC from your phone over local Wi-Fi.
      </p>

      {/* CTA Buttons */}
      <div className="mt-8 flex flex-col sm:flex-row items-center gap-4">
        <OsDownloadButton />
        <a
          href="#demo"
          className="px-6 py-3.5 rounded-2xl glass-pill text-slate-200 hover:text-white font-semibold text-sm transition-colors"
        >
          Try In-Browser Demo ↓
        </a>
      </div>

      {/* Feature Pills */}
      <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-4 w-full max-w-3xl text-xs font-medium text-slate-300">
        <div className="p-3 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center gap-2">
          <Cpu className="w-4 h-4 text-volt-400" />
          <span>RAM Hibernation</span>
        </div>
        <div className="p-3 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center gap-2">
          <Layers className="w-4 h-4 text-sky-400" />
          <span>Tab Discarding</span>
        </div>
        <div className="p-3 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center gap-2">
          <HardDrive className="w-4 h-4 text-emerald-400" />
          <span>Developer Bloat</span>
        </div>
        <div className="p-3 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center gap-2">
          <Smartphone className="w-4 h-4 text-purple-400" />
          <span>LAN Mobile Sync</span>
        </div>
      </div>
    </section>
  );
};
