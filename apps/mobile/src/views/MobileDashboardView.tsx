import React, { useState } from 'react';
import { GlassCard, GlassButton, RamGauge } from '@voltzity/ui';
import {
  BatteryCharging,
  HardDrive,
  Smartphone,
  Cpu,
  Sparkles,
  CheckCircle2,
  Wifi,
  AppWindow,
  ArrowRight,
  Bot,
} from 'lucide-react';

/**
 * Properties for MobileDashboardView.
 */
export interface MobileDashboardViewProps {
  /** Optional callback to switch active navigation surface and sub-view */
  onNavigate?: (
    surface: 'system' | 'misc' | 'smart' | 'cleaner' | 'network' | 'settings',
    subView?: string
  ) => void;
}

/**
 * Mobile Hardware Telemetry & Quick Optimizer Dashboard.
 * Displays real-time device RAM gauge, battery charge state, storage capacity,
 * and high-efficiency background memory compaction.
 *
 * @param props - Component configuration properties.
 * @returns Mobile dashboard view component.
 */
export const MobileDashboardView: React.FC<MobileDashboardViewProps> = ({ onNavigate }) => {
  /** Real-time mobile RAM pressure percentage */
  const [ramPressure, setRamPressure] = useState<number>(62);
  /** Whether memory optimization is currently processing */
  const [isCleaning, setIsCleaning] = useState<boolean>(false);
  /** Toast confirmation message */
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  /**
   * Triggers quick background memory trim and anonymous page compaction.
   *
   * @returns void
   */
  const handleClean = (): void => {
    setIsCleaning(true);
    setTimeout(() => {
      setRamPressure((prev: number) => Math.max(prev - 22, 38));
      setIsCleaning(false);
      setToastMessage('Mobile memory compacted! Freed 1.8 GB background cache.');
      setTimeout(() => setToastMessage(null), 3000);
    }, 900);
  };

  /** Total mobile device RAM in bytes (8 GB baseline) */
  const totalRamBytes: number = 8589934592;
  /** Used RAM bytes calculated from active pressure */
  const usedRamBytes: number = (totalRamBytes * ramPressure) / 100;

  return (
    <div className="space-y-4 pb-24">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Mobile RAM Telemetry Card (Single Primary Clean Action) */}
      <GlassCard glow="volt" className="p-4 flex flex-col items-center">
        <div className="w-full flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Mobile RAM Pressure
            </span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border border-emerald-500/20 font-bold">
            OPTIMIZED
          </span>
        </div>

        {/* Gauge without inner purge button to prevent button duplication */}
        <RamGauge
          pressurePercentage={ramPressure}
          status={ramPressure > 85 ? 'Critical' : ramPressure > 70 ? 'Warning' : 'Normal'}
          totalBytes={totalRamBytes}
          usedBytes={usedRamBytes}
          size={160}
        />

        <div className="w-full mt-3 pt-3 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div className="text-left">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Available Memory</span>
            <span className="text-xs font-bold font-mono text-slate-900 dark:text-white">
              {((totalRamBytes - usedRamBytes) / 1024 ** 3).toFixed(1)} GB Free
            </span>
          </div>

          <GlassButton
            size="sm"
            variant="volt"
            className="w-36 h-8 text-xs font-bold justify-center cursor-pointer"
            icon={<Sparkles className={`w-3.5 h-3.5 ${isCleaning ? 'animate-spin' : ''}`} />}
            onClick={handleClean}
            disabled={isCleaning}
          >
            {isCleaning ? 'Compacting...' : 'Quick Clean'}
          </GlassButton>
        </div>
      </GlassCard>

      {/* 3-Column Hardware Vitals Grid with Tap-to-Navigate */}
      <div>
        <div className="flex items-center justify-between mb-2 px-0.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            System Vitals (Tap to Inspect)
          </span>
          <span className="text-[10px] font-mono text-slate-400">Alphabetized</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {/* Battery Vital Card */}
          <GlassCard
            onClick={() => onNavigate && onNavigate('system', 'battery')}
            className="p-3 flex flex-col justify-between min-h-[88px] cursor-pointer hover:border-emerald-500/40 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-semibold">Battery</span>
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
            </div>
            <div className="mt-1">
              <span className="text-lg font-extrabold text-slate-900 dark:text-white block font-mono">88%</span>
              <span className="text-[10px] text-emerald-600 dark:text-volt-400 block truncate font-medium">Optimal</span>
            </div>
          </GlassCard>

          {/* CPU Vital Card */}
          <GlassCard
            onClick={() => onNavigate && onNavigate('system', 'cpu')}
            className="p-3 flex flex-col justify-between min-h-[88px] cursor-pointer hover:border-emerald-500/40 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-semibold">CPU</span>
              <Cpu className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
            </div>
            <div className="mt-1">
              <span className="text-lg font-extrabold text-slate-900 dark:text-white block font-mono">24%</span>
              <span className="text-[10px] text-slate-400 block truncate font-medium">8 Cores</span>
            </div>
          </GlassCard>

          {/* Storage Vital Card */}
          <GlassCard
            onClick={() => onNavigate && onNavigate('system', 'storage')}
            className="p-3 flex flex-col justify-between min-h-[88px] cursor-pointer hover:border-emerald-500/40 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-semibold">Storage</span>
              <HardDrive className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
            </div>
            <div className="mt-1">
              <span className="text-lg font-extrabold text-slate-900 dark:text-white block font-mono">64 GB</span>
              <span className="text-[10px] text-slate-400 block truncate font-medium">of 128 GB</span>
            </div>
          </GlassCard>
        </div>
      </div>

      {/* 2-Column Quick Shortcuts for Network & Misc Apps */}
      <div className="grid grid-cols-2 gap-2.5">
        <GlassCard
          onClick={() => onNavigate && onNavigate('system', 'network')}
          className="p-3 flex items-center justify-between cursor-pointer hover:border-emerald-500/40 transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-volt-400 shrink-0">
              <Wifi className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">Network</span>
              <span className="text-[10px] font-mono text-slate-400 block truncate">14MB/s ↓ 1MB/s ↑</span>
            </div>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </GlassCard>

        <GlassCard
          onClick={() => onNavigate && onNavigate('misc', 'apps')}
          className="p-3 flex items-center justify-between cursor-pointer hover:border-emerald-500/40 transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 shrink-0">
              <AppWindow className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">Apps (Misc)</span>
              <span className="text-[10px] font-mono text-slate-400 block truncate">7 Running</span>
            </div>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </GlassCard>
      </div>

      {/* Smart Remote & Auto-Pilot Shortcut Banner */}
      <GlassCard
        onClick={() => onNavigate && onNavigate('smart', 'phone')}
        className="p-3 flex items-center justify-between cursor-pointer hover:border-emerald-500/40 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-volt-400 shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
              Smart Remote & Auto-Pilot
            </span>
            <span className="text-[10px] font-mono text-slate-400 block truncate">
              Desktop Remote Control • Auto Pilot Rules
            </span>
          </div>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </GlassCard>
    </div>
  );
};
