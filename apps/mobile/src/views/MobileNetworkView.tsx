import React, { useState } from 'react';
import { GlassCard, GlassButton, RamGauge, formatSpeedFromMbps } from '@voltzity/ui';
import { Wifi, Activity, Radio, ArrowDown, ArrowUp } from 'lucide-react';

/**
 * Mobile Network Bandwidth & Latency Telemetry View.
 * Displays real-time download/upload throughput, ping round-trip time,
 * jitter variance, and mobile network interface diagnostics.
 *
 * @returns Mobile network diagnostic component.
 */
export const MobileNetworkView: React.FC = () => {
  /** Download bandwidth in Mbps (baseline 14MB/s matching system tray) */
  const [downloadMbps, setDownloadMbps] = useState<number>(14.0);
  /** Upload bandwidth in Mbps (baseline 1MB/s matching system tray) */
  const [uploadMbps, setUploadMbps] = useState<number>(1.0);
  /** Round-trip ping latency in milliseconds */
  const [pingMs, setPingMs] = useState<number>(14);
  /** Jitter variance in milliseconds */
  const [jitterMs, setJitterMs] = useState<number>(2.1);
  /** Packet loss percentage */
  const [packetLossPercent, setPacketLossPercent] = useState<number>(0.0);
  /** Whether a speed test simulation is in progress */
  const [isTesting, setIsTesting] = useState<number | boolean>(false);

  /** Runs lightweight mobile network speed diagnostic */
  const handleSpeedTest = (): void => {
    setIsTesting(true);
    setTimeout(() => {
      setDownloadMbps(28.5);
      setUploadMbps(4.2);
      setPingMs(11);
      setJitterMs(1.5);
      setPacketLossPercent(0.0);
      setIsTesting(false);
    }, 1200);
  };

  /** Combined throughput percentage calculated against standard 250 Mbps mobile baseline */
  const networkLoadPercent: number = Math.min(
    100,
    Math.round(((downloadMbps + uploadMbps) / 250) * 100)
  );

  return (
    <div className="space-y-4 pb-20">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Wifi className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
            Mobile Network & Wi-Fi
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time connection speed, latency, and cellular bandwidth diagnostics.
          </p>
        </div>

        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 border border-emerald-500/20 font-bold shrink-0">
          5 GHz WI-FI
        </span>
      </div>

      {/* Hero Throughput Gauge Card */}
      <GlassCard glow="volt" className="p-4 flex flex-col items-center">
        <RamGauge
          pressurePercentage={networkLoadPercent}
          status="Normal"
          totalBytes={250}
          usedBytes={downloadMbps + uploadMbps}
          size={140}
          customCenterValue={`${networkLoadPercent}%`}
        />

        <div className="text-center mt-2">
          <div className="text-xs font-semibold text-slate-900 dark:text-white">
            Jitter: <strong className="text-emerald-600 dark:text-volt-400 font-mono">{jitterMs} ms</strong> (Optimal) • Ping: <strong className="font-mono">{pingMs} ms</strong>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
            Voltzity-Ultra-5G (Wi-Fi 6) • {packetLossPercent.toFixed(1)}% Loss
          </span>
        </div>

        <div className="w-full mt-3 pt-3 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-center">
          <GlassButton
            size="sm"
            variant="volt"
            className="w-full h-8 text-xs font-bold justify-center"
            icon={<Activity className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />}
            onClick={handleSpeedTest}
            disabled={!!isTesting}
          >
            {isTesting ? 'Testing Speed...' : 'Run Mobile Speed Test'}
          </GlassButton>
        </div>
      </GlassCard>

      {/* 4-Card Diagnostics Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <GlassCard className="p-3 flex flex-col justify-between min-h-[76px]">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Download</span>
            <ArrowDown className="w-3.5 h-3.5 text-emerald-500 dark:text-volt-400" />
          </div>
          <div className="mt-1">
            <span className="text-base font-extrabold text-slate-900 dark:text-white block font-mono">
              {formatSpeedFromMbps(downloadMbps)}
            </span>
          </div>
        </GlassCard>

        <GlassCard className="p-3 flex flex-col justify-between min-h-[76px]">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Upload</span>
            <ArrowUp className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
          </div>
          <div className="mt-1">
            <span className="text-base font-extrabold text-slate-900 dark:text-white block font-mono">
              {formatSpeedFromMbps(uploadMbps)}
            </span>
          </div>
        </GlassCard>

        <GlassCard className="p-3 flex flex-col justify-between min-h-[76px]">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Latency</span>
            <Activity className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
          </div>
          <div className="mt-1">
            <span className="text-base font-extrabold text-slate-900 dark:text-white block font-mono">
              {pingMs} ms
            </span>
          </div>
        </GlassCard>

        <GlassCard className="p-3 flex flex-col justify-between min-h-[76px]">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Stability</span>
            <Radio className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="mt-1">
            <span className="text-base font-extrabold text-slate-900 dark:text-white block font-mono">
              Clean
            </span>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
