import React, { useState, useEffect, useCallback } from 'react';
import { GlassCard, GlassButton, RamGauge, Logger, formatBytes, formatNetworkSpeed } from '@voltzity/ui';
import {
  Wifi,
  Download,
  Upload,
  RefreshCw,
  CheckCircle2,
  Globe,
} from 'lucide-react';
import type { NetworkInterfaceTelemetryDto } from '../services/tauri/voltzService';

/**
 * Props for NetworkView component.
 */
export interface NetworkViewProps {
  /** Whether the network view is currently active in viewport */
  isActive?: boolean;
}

/**
 * Dedicated Live Network Telemetry View.
 * Displays real-time aggregate RX/TX throughput, cumulative transfer totals,
 * and per-interface OS counters from `sysinfo::Networks`.
 *
 * @param props - Component configuration properties.
 * @returns Master Network telemetry view.
 */
export const NetworkView: React.FC<NetworkViewProps> = ({ isActive = true }) => {
  /** Aggregate receive throughput in bytes/sec */
  const [rxBytesPerSec, setRxBytesPerSec] = useState<number>(0);
  /** Aggregate transmit throughput in bytes/sec */
  const [txBytesPerSec, setTxBytesPerSec] = useState<number>(0);
  /** Cumulative received bytes across all interfaces */
  const [totalReceivedBytes, setTotalReceivedBytes] = useState<number>(0);
  /** Cumulative transmitted bytes across all interfaces */
  const [totalTransmittedBytes, setTotalTransmittedBytes] = useState<number>(0);
  /** Real hardware/OS network interfaces */
  const [interfaces, setInterfaces] = useState<NetworkInterfaceTelemetryDto[]>([]);
  /** Whether a manual refresh is in flight */
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  /** Action notification toast */
  const [notification, setNotification] = useState<string | null>(null);

  const fetchNetworkTelemetry = useCallback(async () => {
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      const snap = await voltzService.getNetworkTelemetry();
      setRxBytesPerSec(snap.total_rx_bytes_per_sec);
      setTxBytesPerSec(snap.total_tx_bytes_per_sec);
      setTotalReceivedBytes(snap.total_received_bytes);
      setTotalTransmittedBytes(snap.total_transmitted_bytes);
      setInterfaces(snap.interfaces);
    } catch (err) {
      Logger.warn('NetworkView', `Network telemetry fetch failed: ${err}`);
    }
  }, []);

  useEffect(() => {
    if (!isActive) return;
    fetchNetworkTelemetry();
    const interval = setInterval(fetchNetworkTelemetry, 2500);
    return () => clearInterval(interval);
  }, [isActive, fetchNetworkTelemetry]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await fetchNetworkTelemetry();
    setIsRefreshing(false);
    setNotification('Live network interface counters refreshed.');
    setTimeout(() => setNotification(null), 2500);
  };

  /** Relative throughput indicator scaled against 100 MB/s gigabit reference */
  const throughputLoadPercent = Math.min(
    100,
    Math.round(((rxBytesPerSec + txBytesPerSec) / (100 * 1024 * 1024)) * 100)
  );

  const activeInterfaces = interfaces.filter(
    (iface) => iface.rx_bytes_per_sec > 0 || iface.tx_bytes_per_sec > 0 || iface.total_received_bytes > 0
  );

  return (
    <div className="h-full flex flex-col space-y-4 overflow-hidden">
      {notification && (
        <div className="px-4 py-2 rounded-xl bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 text-xs font-semibold flex items-center justify-between shadow-lg animate-fade-in shrink-0">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
            {notification}
          </span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-[11px] underline opacity-80 hover:opacity-100 cursor-pointer ml-3"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. Top Header & Live Bandwidth Dashboard Card */}
      <GlassCard className="p-4 md:p-5 shrink-0">
        <div className="flex flex-col gap-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-3.5 min-w-0">
              <RamGauge
                pressurePercentage={throughputLoadPercent}
                status="Normal"
                totalBytes={100}
                usedBytes={throughputLoadPercent}
                size={84}
                customCenterValue={`${throughputLoadPercent}%`}
              />
              <div className="min-w-0 flex flex-col justify-center">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    Network & Interface Telemetry
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border shrink-0 bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border-emerald-500/20">
                    {activeInterfaces.length} ACTIVE INTERFACES
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Down: <strong className="text-emerald-600 dark:text-volt-400 font-mono text-sm">{formatNetworkSpeed(rxBytesPerSec)}</strong> • Up: <strong className="text-slate-900 dark:text-white font-mono text-sm">{formatNetworkSpeed(txBytesPerSec)}</strong>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1 sm:line-clamp-2">
                  Live OS interface counters via sysinfo • {interfaces.length} detected adapters
                </p>
              </div>
            </div>

            <div className="flex items-center shrink-0 justify-end">
              <GlassButton
                variant="volt"
                size="sm"
                className="w-40 h-9 justify-center text-center font-bold"
                icon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
                onClick={handleManualRefresh}
                disabled={isRefreshing}
              >
                {isRefreshing ? 'Refreshing...' : 'Refresh Counters'}
              </GlassButton>
            </div>
          </div>

          {/* Tier 2: 4-Column Real Metric Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs">
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] flex items-center gap-1 truncate">
                <Download className="w-3 h-3 text-emerald-500" /> Download Rate
              </span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {formatNetworkSpeed(rxBytesPerSec)}
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] flex items-center gap-1 truncate">
                <Upload className="w-3 h-3 text-sky-500" /> Upload Rate
              </span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {formatNetworkSpeed(txBytesPerSec)}
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Total Received</span>
              <span className="font-bold text-emerald-600 dark:text-volt-400 text-xs font-mono block">
                {formatBytes(totalReceivedBytes)}
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Total Transmitted</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {formatBytes(totalTransmittedBytes)}
              </span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 2. Main Content Card: Real Network Interfaces */}
      <GlassCard className="flex-1 min-h-0 flex flex-col p-4 md:p-5 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10 shrink-0">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
              <span>Detected OS Network Interfaces</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Per-adapter live RX/TX throughput and cumulative byte counters.
            </p>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto smooth-scroll-container space-y-2 pr-1.5 mt-3">
          {interfaces.map((iface) => {
            const isActiveAdapter = iface.rx_bytes_per_sec > 0 || iface.tx_bytes_per_sec > 0 || iface.total_received_bytes > 0;
            return (
              <div
                key={iface.name}
                className="p-3 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-volt-400 shrink-0">
                    <Wifi className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span className="font-mono">{iface.name}</span>
                      <span
                        className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold ${
                          isActiveAdapter
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-volt-400'
                            : 'bg-slate-200 dark:bg-white/10 text-slate-500'
                        }`}
                      >
                        {isActiveAdapter ? 'ACTIVE' : 'IDLE'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5 truncate">
                      MAC: {iface.mac_address || 'Unavailable'} • RX Total: {formatBytes(iface.total_received_bytes)} • TX Total: {formatBytes(iface.total_transmitted_bytes)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-mono shrink-0">
                  <span className="text-emerald-600 dark:text-volt-400 font-bold">
                    ↓ {formatNetworkSpeed(iface.rx_bytes_per_sec)}
                  </span>
                  <span className="text-sky-600 dark:text-sky-400 font-bold">
                    ↑ {formatNetworkSpeed(iface.tx_bytes_per_sec)}
                  </span>
                </div>
              </div>
            );
          })}

          {interfaces.length === 0 && (
            <div className="text-center py-8 text-xs text-slate-500 dark:text-slate-400">
              Waiting for OS network interface counters...
            </div>
          )}
        </div>
      </GlassCard>
    </div>
  );
};
