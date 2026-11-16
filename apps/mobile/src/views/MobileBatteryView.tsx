import React, { useState } from 'react';
import { GlassCard, GlassButton } from '@voltzity/ui';
import { BatteryCharging, Battery, Zap, Thermometer, ShieldCheck, RefreshCw } from 'lucide-react';

/**
 * Mobile Device Battery Health & Telemetry View.
 * Displays real-time battery charge percentage, charging status,
 * health condition, thermal diagnostics, and battery optimization modes.
 *
 * @returns Mobile battery management component.
 */
export const MobileBatteryView: React.FC = () => {
  /** Active battery charge percentage */
  const [chargePercent] = useState<number>(88);
  /** Whether the device is actively charging */
  const [isCharging] = useState<boolean>(true);
  /** Battery hardware health condition percentage */
  const [healthPercent] = useState<number>(98);
  /** Hardware charge cycle count */
  const [cycleCount] = useState<number>(64);
  /** Battery temperature in degrees Celsius */
  const [temperatureCelsius] = useState<number>(28.4);
  /** Whether low power mode is active */
  const [isLowPowerMode, setIsLowPowerMode] = useState<boolean>(false);
  /** Action confirmation notification */
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  /** Toggles mobile low power optimization profile */
  const handleTogglePowerMode = (): void => {
    setIsLowPowerMode((prev) => !prev);
    const modeName: string = !isLowPowerMode ? 'Low Power Mode' : 'Standard Power Mode';
    setStatusNotice(`${modeName} activated.`);
    setTimeout(() => setStatusNotice(null), 2500);
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BatteryCharging className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
            Battery & Power Vitals
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time battery level, health condition, and power saving modes.
          </p>
        </div>

        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border border-emerald-500/20 font-bold shrink-0">
          {isCharging ? 'CHARGING' : 'ON BATTERY'}
        </span>
      </div>

      {/* Notice Banner */}
      {statusNotice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
          <Zap className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Hero Charge Card */}
      <GlassCard glow="volt" className="p-5 flex flex-col items-center text-center">
        <div className="p-4 rounded-3xl bg-emerald-500/15 text-emerald-600 dark:text-volt-400 border border-emerald-500/30 mb-3">
          {isCharging ? <BatteryCharging className="w-12 h-12" /> : <Battery className="w-12 h-12" />}
        </div>

        <div className="text-4xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
          {chargePercent}%
        </div>
        <span className="text-xs font-bold text-emerald-600 dark:text-volt-400 mt-1">
          {isCharging ? 'Connected to Fast Charger • 42m to full' : 'Healthy Discharging Rate'}
        </span>

        <div className="w-full mt-4 pt-4 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div className="text-left">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Battery Longevity</span>
            <span className="text-xs font-bold font-mono text-slate-900 dark:text-white">
              {healthPercent}% Maximum Capacity
            </span>
          </div>

          <GlassButton
            size="sm"
            variant={isLowPowerMode ? 'volt' : 'secondary'}
            className="h-8 text-xs font-bold justify-center"
            onClick={handleTogglePowerMode}
          >
            {isLowPowerMode ? 'Disable Low Power' : 'Enable Low Power'}
          </GlassButton>
        </div>
      </GlassCard>

      {/* 4-Card Hardware Metric Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <GlassCard className="p-3 flex flex-col justify-between min-h-[76px]">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Cycle Count</span>
            <RefreshCw className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
          </div>
          <div className="mt-1">
            <span className="text-base font-extrabold text-slate-900 dark:text-white block font-mono">
              {cycleCount} Cycles
            </span>
          </div>
        </GlassCard>

        <GlassCard className="p-3 flex flex-col justify-between min-h-[76px]">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Temperature</span>
            <Thermometer className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="mt-1">
            <span className="text-base font-extrabold text-slate-900 dark:text-white block font-mono">
              {temperatureCelsius}°C (Cool)
            </span>
          </div>
        </GlassCard>

        <GlassCard className="p-3 flex flex-col justify-between min-h-[76px]">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Hardware Health</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 dark:text-volt-400" />
          </div>
          <div className="mt-1">
            <span className="text-base font-extrabold text-slate-900 dark:text-white block font-mono">
              Normal
            </span>
          </div>
        </GlassCard>

        <GlassCard className="p-3 flex flex-col justify-between min-h-[76px]">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Power Adapter</span>
            <Zap className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
          </div>
          <div className="mt-1">
            <span className="text-base font-extrabold text-slate-900 dark:text-white block font-mono">
              30W USB-PD
            </span>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
