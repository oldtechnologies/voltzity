import React from 'react';
import { GlassCard, GlassButton, formatBytes, formatNetworkSpeed } from '@voltzity/ui';
import { Wifi, RefreshCw, ArrowDown, ArrowUp } from 'lucide-react';
import type { NetSnap } from '../../services/mobileTelemetryService';

/** Props for MobileNetworkTab. */
export interface MobileNetworkTabProps {
  /** Network interface telemetry snapshot. */
  net: NetSnap | null;
  /** Refreshes network counters. */
  onRefresh: () => void;
}

/**
 * Mobile Network & Interface Telemetry tab with fixed Card 1 and scrollable Card 2 interfaces.
 */
export const MobileNetworkTab: React.FC<MobileNetworkTabProps> = ({ net, onRefresh }) => (
  <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
    <GlassCard className="p-5 space-y-4 shrink-0">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Network & Interface Telemetry
            </h3>
            <span className="text-[9px] font-mono px-2 py-0.5 rounded-full font-bold border shrink-0 bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border-emerald-500/20">
              ACTIVE INTERFACES
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate mt-0.5">
            ↓ {formatNetworkSpeed(net?.total_rx_bytes_per_sec ?? 0)} • ↑ {formatNetworkSpeed(net?.total_tx_bytes_per_sec ?? 0)}
          </p>
        </div>
        <GlassButton
          size="sm"
          variant="secondary"
          className="w-28 justify-center shrink-0"
          icon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={onRefresh}
        >
          Refresh
        </GlassButton>
      </div>

      <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80 dark:border-white/10 text-xs">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <span className="text-[10px] text-slate-500 flex items-center gap-1">
            <ArrowDown className="w-3 h-3 text-emerald-500" /> Download Speed
          </span>
          <span className="font-bold font-mono text-emerald-600 dark:text-volt-400">
            {formatNetworkSpeed(net?.total_rx_bytes_per_sec ?? 0)}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <span className="text-[10px] text-slate-500 flex items-center gap-1">
            <ArrowUp className="w-3 h-3 text-sky-500" /> Upload Speed
          </span>
          <span className="font-bold font-mono text-sky-600 dark:text-sky-400">
            {formatNetworkSpeed(net?.total_tx_bytes_per_sec ?? 0)}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <span className="text-[10px] text-slate-500 block">Total Received</span>
          <span className="font-bold font-mono text-slate-900 dark:text-white">
            {formatBytes(net?.total_received_bytes ?? 0)}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <span className="text-[10px] text-slate-500 block">Total Transmitted</span>
          <span className="font-bold font-mono text-slate-900 dark:text-white">
            {formatBytes(net?.total_transmitted_bytes ?? 0)}
          </span>
        </div>
      </div>
    </GlassCard>

    <GlassCard className="p-4 flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
      <div className="pb-2 border-b border-slate-200 dark:border-white/10 shrink-0">
        <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400" />
          Detected OS Network Interfaces ({net?.interfaces?.length ?? 0})
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Real-time per-interface throughput and cumulative transfer counters.
        </p>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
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
        {(net?.interfaces?.length ?? 0) === 0 && (
          <div className="text-center py-4 text-xs text-slate-400">
            No network interfaces exposed by OS sandbox.
          </div>
        )}
      </div>
    </GlassCard>
  </div>
);
