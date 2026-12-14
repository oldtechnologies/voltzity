import React, { useState, useEffect, useCallback } from 'react';
import { GlassCard, GlassButton, RamGauge, formatBytes, formatNetworkSpeed } from '@voltzity/ui';
import { BatteryCharging, Cpu, Gauge, Wifi, RefreshCw, Zap } from 'lucide-react';

export type MobileVitalsSubTab = 'battery' | 'cpu' | 'memory' | 'network';

interface CpuCore {
  id: number;
  core_type: string;
  usage_percent: number;
  frequency_mhz: number;
}

interface CpuSnap {
  brand: string;
  total_usage_percent: number;
  logical_core_count: number;
  physical_core_count: number;
  cores: CpuCore[];
}

interface MemSnap {
  total_bytes: number;
  used_bytes: number;
  active_bytes: number;
  wired_bytes: number;
  compressed_bytes: number;
  reclaimable_bytes: number;
  pressure_percentage: number;
}

interface NetIface {
  name: string;
  rx_bytes_per_sec: number;
  tx_bytes_per_sec: number;
  total_received_bytes: number;
  total_transmitted_bytes: number;
  mac_address: string;
}

interface NetSnap {
  total_rx_bytes_per_sec: number;
  total_tx_bytes_per_sec: number;
  total_received_bytes: number;
  total_transmitted_bytes: number;
  interfaces: NetIface[];
}

/**
 * Mobile Vitals View (Battery, CPU, Memory, Network — Free for all users).
 * Powered by live `voltzity-core` Tauri IPC telemetry.
 */
export const MobileVitalsView: React.FC = () => {
  const [subTab, setSubTab] = useState<MobileVitalsSubTab>('battery');
  const [batteryPct, setBatteryPct] = useState<number>(0);
  const [storageUsed, setStorageUsed] = useState<number>(0);
  const [storageTotal, setStorageTotal] = useState<number>(0);
  const [cpu, setCpu] = useState<CpuSnap | null>(null);
  const [mem, setMem] = useState<MemSnap | null>(null);
  const [net, setNet] = useState<NetSnap | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refreshVitals = useCallback(async () => {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      if (subTab === 'battery') {
        const mob = await invoke<any>('get_mobile_telemetry');
        if (mob) {
          setBatteryPct(Math.round(Number(mob.battery_percentage ?? 0)));
          setStorageUsed(Number(mob.storage_used_bytes ?? 0));
          setStorageTotal(Number(mob.storage_total_bytes ?? 0));
        }
      } else if (subTab === 'cpu') {
        const snap = await invoke<CpuSnap>('get_cpu_telemetry');
        setCpu(snap);
      } else if (subTab === 'memory') {
        const snap = await invoke<MemSnap>('get_memory_telemetry');
        setMem(snap);
      } else if (subTab === 'network') {
        const snap = await invoke<NetSnap>('get_network_telemetry');
        setNet(snap);
      }
    } catch {
      // Ignore outside Tauri runtime
    }
  }, [subTab]);

  useEffect(() => {
    refreshVitals();
    const interval = setInterval(refreshVitals, 3000);
    return () => clearInterval(interval);
  }, [refreshVitals]);

  const handleTrimHeap = async () => {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const freed = await invoke<number>('trim_memory_cache');
      await refreshVitals();
      setNotice(`Trimmed ${(freed / 1024).toFixed(0)} KB app heap`);
      setTimeout(() => setNotice(null), 3000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Sub-tabs matching Desktop VITALS ascending order */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { id: 'battery', label: 'Battery', icon: <BatteryCharging className="w-3.5 h-3.5" /> },
            { id: 'cpu', label: 'CPU', icon: <Cpu className="w-3.5 h-3.5" /> },
            { id: 'memory', label: 'Memory', icon: <Gauge className="w-3.5 h-3.5" /> },
            { id: 'network', label: 'Network', icon: <Wifi className="w-3.5 h-3.5" /> },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
              subTab === tab.id
                ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                : 'bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
          {notice}
        </div>
      )}

      {/* Battery */}
      {subTab === 'battery' && (
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <RamGauge
                pressurePercentage={batteryPct}
                status="Normal"
                totalBytes={100}
                usedBytes={batteryPct}
                size={78}
                customCenterValue={`${batteryPct}%`}
              />
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Device Battery</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Live device power & storage telemetry
                </p>
              </div>
            </div>
            <GlassButton size="sm" variant="secondary" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={refreshVitals}>
              Refresh
            </GlassButton>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
              <span className="text-[10px] text-slate-500 block">Storage Used</span>
              <span className="font-bold font-mono text-slate-900 dark:text-white">{formatBytes(storageUsed)}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
              <span className="text-[10px] text-slate-500 block">Storage Capacity</span>
              <span className="font-bold font-mono text-slate-900 dark:text-white">{formatBytes(storageTotal)}</span>
            </div>
          </div>
        </GlassCard>
      )}

      {/* CPU */}
      {subTab === 'cpu' && (
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <RamGauge
                pressurePercentage={Math.round(cpu?.total_usage_percent ?? 0)}
                status="Normal"
                totalBytes={100}
                usedBytes={cpu?.total_usage_percent ?? 0}
                size={78}
                customCenterValue={`${(cpu?.total_usage_percent ?? 0).toFixed(1)}%`}
              />
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{cpu?.brand || 'System Processor'}</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  All-core average • {cpu?.logical_core_count ?? 0} logical cores
                </p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(cpu?.cores ?? []).map((core) => (
              <div
                key={core.id}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10"
              >
                <div className="flex justify-between text-[10px] font-mono text-slate-500">
                  <span>Core {core.id + 1}</span>
                  <span>{Math.round(core.usage_percent)}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 mt-1.5 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 dark:bg-volt-400 rounded-full"
                    style={{ width: `${Math.min(100, Math.round(core.usage_percent))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Memory */}
      {subTab === 'memory' && (
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3.5">
              <RamGauge
                pressurePercentage={Math.round(mem?.pressure_percentage ?? 0)}
                status="Normal"
                totalBytes={mem?.total_bytes ?? 0}
                usedBytes={mem?.used_bytes ?? 0}
                size={78}
                customCenterValue={`${Math.round(mem?.pressure_percentage ?? 0)}%`}
              />
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">System Memory</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {formatBytes(mem?.used_bytes ?? 0)} of {formatBytes(mem?.total_bytes ?? 0)} used
                </p>
              </div>
            </div>
            <GlassButton size="sm" variant="volt" icon={<Zap className="w-3.5 h-3.5" />} onClick={handleTrimHeap}>
              Trim Heap
            </GlassButton>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
              <span className="text-[10px] text-slate-500 block">Active</span>
              <span className="font-bold font-mono">{formatBytes(mem?.active_bytes ?? 0)}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
              <span className="text-[10px] text-slate-500 block">Reclaimable</span>
              <span className="font-bold font-mono text-emerald-600 dark:text-volt-400">{formatBytes(mem?.reclaimable_bytes ?? 0)}</span>
            </div>
          </div>
        </GlassCard>
      )}

      {/* Network */}
      {subTab === 'network' && (
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Network Interfaces</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                ↓ {formatNetworkSpeed(net?.total_rx_bytes_per_sec ?? 0)} • ↑ {formatNetworkSpeed(net?.total_tx_bytes_per_sec ?? 0)}
              </p>
            </div>
            <GlassButton size="sm" variant="secondary" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={refreshVitals}>
              Refresh
            </GlassButton>
          </div>
          <div className="space-y-2">
            {(net?.interfaces ?? []).map((iface) => (
              <div
                key={iface.name}
                className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-center justify-between text-xs font-mono"
              >
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{iface.name}</div>
                  <div className="text-[10px] text-slate-500">
                    RX {formatBytes(iface.total_received_bytes)} • TX {formatBytes(iface.total_transmitted_bytes)}
                  </div>
                </div>
                <div className="text-right text-[11px]">
                  <div className="text-emerald-600 dark:text-volt-400">↓ {formatNetworkSpeed(iface.rx_bytes_per_sec)}</div>
                  <div className="text-sky-500">↑ {formatNetworkSpeed(iface.tx_bytes_per_sec)}</div>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
};
