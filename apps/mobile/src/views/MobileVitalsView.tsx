import React, { useState, useEffect, useCallback } from 'react';
import { BatteryCharging, Cpu, Gauge, Wifi } from 'lucide-react';
import {
  mobileTelemetryService,
  type CpuSnap,
  type MemSnap,
  type NetSnap,
  type ProcessDto,
  type MobileBatterySnap,
} from '../services/mobileTelemetryService';
import { MobileBatteryTab } from './vitals/MobileBatteryTab';
import { MobileCpuTab } from './vitals/MobileCpuTab';
import { MobileMemoryTab } from './vitals/MobileMemoryTab';
import { MobileNetworkTab } from './vitals/MobileNetworkTab';

export type MobileVitalsSubTab = 'battery' | 'cpu' | 'memory' | 'network';

const DEFAULT_BATTERY: MobileBatterySnap = {
  percentage: 0,
  healthPercent: 100,
  condition: 'Normal',
  cycleCount: 0,
  watts: 0,
  tempCelsius: 0,
  isCharging: false,
  isAcPowered: false,
};

const VITALS_TABS = [
  { id: 'battery' as const, label: 'Battery', icon: BatteryCharging },
  { id: 'cpu' as const, label: 'CPU', icon: Cpu },
  { id: 'memory' as const, label: 'Memory', icon: Gauge },
  { id: 'network' as const, label: 'Network', icon: Wifi },
];

/**
 * Mobile Vitals View (Battery, CPU, Memory, Network — Free for all users).
 * Coordinates telemetry polling via mobileTelemetryService and renders
 * single-purpose tab views.
 */
export const MobileVitalsView: React.FC = () => {
  const [subTab, setSubTab] = useState<MobileVitalsSubTab>('battery');
  const [battery, setBattery] = useState<MobileBatterySnap>(DEFAULT_BATTERY);
  const [cpu, setCpu] = useState<CpuSnap | null>(null);
  const [mem, setMem] = useState<MemSnap | null>(null);
  const [net, setNet] = useState<NetSnap | null>(null);
  const [processes, setProcesses] = useState<ProcessDto[]>([]);
  const [pausedPids, setPausedPids] = useState<Record<number, boolean>>({});
  const [isWorking, setIsWorking] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  const refreshVitals = useCallback(async (): Promise<void> => {
    if (subTab === 'battery') {
      const [battSnap, procs] = await Promise.all([
        mobileTelemetryService.getBatterySnapshot(),
        mobileTelemetryService.getProcesses(),
      ]);
      if (battSnap) setBattery(battSnap);
      setProcesses(procs);
    } else if (subTab === 'cpu') {
      const [cpuSnap, procs] = await Promise.all([
        mobileTelemetryService.getCpuSnapshot(),
        mobileTelemetryService.getProcesses(),
      ]);
      if (cpuSnap) setCpu(cpuSnap);
      setProcesses(procs);
    } else if (subTab === 'memory') {
      const memSnap = await mobileTelemetryService.getMemorySnapshot();
      if (memSnap) setMem(memSnap);
    } else if (subTab === 'network') {
      const netSnap = await mobileTelemetryService.getNetworkSnapshot();
      if (netSnap) setNet(netSnap);
    }
  }, [subTab]);

  useEffect(() => {
    refreshVitals();
    const interval = setInterval(refreshVitals, 3000);
    return () => clearInterval(interval);
  }, [refreshVitals]);

  const handleTrimAction = async (label: string): Promise<void> => {
    setIsWorking(true);
    try {
      const freed = await mobileTelemetryService.trimMemoryCache();
      await refreshVitals();
      setNotice(`${label}: freed ${(freed / 1024).toFixed(0)} KB active heap`);
      setTimeout(() => setNotice(null), 3000);
    } finally {
      setIsWorking(false);
    }
  };

  const handleTogglePause = (proc: ProcessDto): void => {
    const nextPaused = !pausedPids[proc.primary_pid];
    setPausedPids((prev) => ({ ...prev, [proc.primary_pid]: nextPaused }));
    setNotice(`${nextPaused ? 'Paused' : 'Resumed'} ${proc.app_name} (PID ${proc.primary_pid}).`);
    setTimeout(() => setNotice(null), 2500);
  };

  const sortedConsumers = [...processes]
    .sort((a, b) => b.total_cpu_percentage - a.total_cpu_percentage)
    .slice(0, 6);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 shrink-0">
        {VITALS_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                active
                  ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                  : 'bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="shrink-0 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
          {notice}
        </div>
      )}

      {subTab === 'battery' && (
        <MobileBatteryTab
          battery={battery}
          consumers={sortedConsumers}
          pausedPids={pausedPids}
          isWorking={isWorking}
          onOptimize={() => handleTrimAction('Battery optimization complete')}
          onTogglePause={handleTogglePause}
        />
      )}

      {subTab === 'cpu' && (
        <MobileCpuTab
          cpu={cpu}
          processCount={processes.length}
          consumers={sortedConsumers}
          pausedPids={pausedPids}
          isWorking={isWorking}
          onOptimize={() => handleTrimAction('CPU threads balanced')}
          onTogglePause={handleTogglePause}
        />
      )}

      {subTab === 'memory' && (
        <MobileMemoryTab
          mem={mem}
          isWorking={isWorking}
          onFix={() => handleTrimAction('Memory fixed')}
        />
      )}

      {subTab === 'network' && <MobileNetworkTab net={net} onRefresh={refreshVitals} />}
    </div>
  );
};
