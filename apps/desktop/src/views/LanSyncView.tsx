import React, { useState, useEffect } from 'react';
import { GlassCard, GlassButton } from '@voltzity/ui';
import {
  Smartphone,
  RefreshCw,
  Clock,
  Unlink,
  Radio,
} from 'lucide-react';

/**
 * Model representing an actively connected mobile companion device.
 */
export interface ConnectedDevice {
  /** Companion device name (e.g., "Pixel 8 Companion"). */
  name: string;
  /** Remote socket client IP address. */
  ip: string;
  /** Connection authorization mode ("account" or "temporary"). */
  mode: string;
  /** Human-readable time when pairing completed. */
  connected_at: string;
  /** Epoch expiration timestamp in seconds for temporary connections. */
  expires_at?: number | null;
}

/**
 * Supported desktop temporary connection timeout presets.
 */
const TIMEOUT_OPTIONS = [
  { label: '60 Seconds', value: 60 },
  { label: '60 Minutes', value: 3600 },
  { label: '60 Days', value: 5184000 },
];

/**
 * Local Wi-Fi (LAN) WebSocket sync view for mobile remote control.
 *
 * @param props - Entitlement tier indicator.
 * @returns Master LAN Sync view.
 */
export const LanSyncView: React.FC<{ isPro: boolean }> = ({ isPro }) => {
  /** Active 6-digit sync PIN retrieved from core Rust state */
  const [pin, setPin] = useState<string>('Loading...');
  /** Single actively connected mobile companion device */
  const [connectedDevice, setConnectedDevice] = useState<ConnectedDevice | null>(null);
  /** Desktop-configurable temporary connection timeout preset in seconds (60, 3600, or 5184000) */
  const [timeoutPreset, setTimeoutPreset] = useState<number>(3600);
  /** Current epoch seconds for dynamic countdown rendering */
  const [currentEpoch, setCurrentEpoch] = useState<number>(Math.floor(Date.now() / 1000));

  useEffect(() => {
    /** Loads active PIN and timeout preset from Tauri backend */
    const loadSyncConfig = async (): Promise<void> => {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const activePin = await invoke<string>('get_lan_pairing_pin');
        setPin(activePin);
        const activeTimeout = await invoke<number>('get_lan_timeout_preset');
        if (activeTimeout) {
          setTimeoutPreset(activeTimeout);
        }
      } catch {
        // Fallback if not running in Tauri window
        setPin('482 019');
      }
    };

    loadSyncConfig();
  }, []);

  // Poll for live connected device state and update current time every 2 seconds
  useEffect(() => {
    let isMounted = true;
    const interval = setInterval(async () => {
      setCurrentEpoch(Math.floor(Date.now() / 1000));
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const dev = await invoke<ConnectedDevice | null>('get_connected_mobile_device');
        if (isMounted) {
          setConnectedDevice(dev);
        }
      } catch {
        // Ignore fallback
      }
    }, 2000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  /**
   * Refreshes the pairing PIN through the Tauri core backend.
   *
   * @returns Promise<void>
   */
  const handleRefreshPin = async (): Promise<void> => {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const newPin = await invoke<string>('refresh_lan_pairing_pin');
      setPin(newPin);
    } catch {
      const num: string = Math.floor(100000 + Math.random() * 900000).toString();
      setPin(`${num.slice(0, 3)} ${num.slice(3)}`);
    }
  };

  /**
   * Updates the desktop-configurable temporary connection timeout preset.
   *
   * @param secs - New timeout preset in seconds.
   * @returns Promise<void>
   */
  const handleTimeoutChange = async (secs: number): Promise<void> => {
    setTimeoutPreset(secs);
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('set_lan_timeout_preset', { timeoutSecs: secs });
    } catch {
      // Ignore if dev browser
    }
  };

  /**
   * Disconnects the actively paired mobile companion.
   *
   * @returns Promise<void>
   */
  const handleDisconnect = async (): Promise<void> => {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('disconnect_mobile_device');
      setConnectedDevice(null);
    } catch {
      setConnectedDevice(null);
    }
  };

  /** Formats remaining expiration seconds into user-friendly text */
  const formatTimeRemaining = (expiresAt?: number | null): string => {
    if (!expiresAt) return 'Permanent (Account Session)';
    const remaining = expiresAt - currentEpoch;
    if (remaining <= 0) return 'Expired';
    if (remaining < 60) return `${remaining}s remaining`;
    if (remaining < 3600) return `${Math.floor(remaining / 60)}m ${remaining % 60}s remaining`;
    const days = Math.floor(remaining / 86400);
    const hours = Math.floor((remaining % 86400) / 3600);
    if (days > 0) return `${days}d ${hours}h remaining`;
    return `${hours}h ${Math.floor((remaining % 3600) / 60)}m remaining`;
  };

  /** Formatted PIN string with spacing */
  const formattedPin: string =
    pin.length === 6 && !pin.includes(' ') ? `${pin.slice(0, 3)} ${pin.slice(3)}` : pin;

  return (
    <div className="space-y-6">
      <GlassCard className="p-6">
        <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-white/10 mb-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-emerald-600 dark:text-volt-400" />
              Mobile Sync & Remote Control
              {!isPro && (
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-emerald-500/10 dark:bg-volt-400/20 text-emerald-700 dark:text-volt-400 border border-emerald-500/20 dark:border-volt-400/30">
                  PRO Only
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Connect your phone to remotely trigger RAM purging and sleep tabs. Desktop pairs with one mobile companion at a time.
            </p>
          </div>

          {/* Temporary Connection Timeout Selector (Desktop-Only Setting) */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400" />
              PIN Timeout:
            </span>
            <div className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
              {TIMEOUT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleTimeoutChange(opt.value)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all cursor-pointer ${
                    timeoutPreset === opt.value
                      ? 'bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Left: 6-Digit PIN & Handshake Box */}
          <div className="flex flex-col items-center justify-between p-6 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/90 dark:border-white/10 h-full">
            <div className="w-full flex flex-col items-center">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-3">
                One-Time Pairing PIN
              </span>
              <div className="text-4xl font-extrabold font-mono tracking-widest text-emerald-600 dark:text-volt-400 py-3 px-6 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-volt-400/30 shadow-sm dark:shadow-volt">
                {formattedPin}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center mt-4 max-w-sm">
                Enter this 6-digit code on the Voltzity Mobile companion app to pair, or connect directly using your shared account.
              </p>
            </div>

            <GlassButton
              size="sm"
              variant="secondary"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={handleRefreshPin}
              className="mt-6 cursor-pointer"
            >
              Generate New PIN
            </GlassButton>
          </div>

          {/* Right: Active Companion */}
          <div className="flex flex-col p-6 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/90 dark:border-white/10 h-full justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/10">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                Active Companion
              </span>
              {connectedDevice && (
                <span className="flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-volt-400 font-mono font-bold shrink-0">
                  <Radio className="w-3 h-3 animate-pulse" />
                  LIVE SESSION
                </span>
              )}
            </div>

            {!connectedDevice ? (
              <div className="flex-1 flex flex-col items-center justify-center py-8 text-center space-y-2">
                <div className="p-3 rounded-2xl bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-slate-500 mb-1">
                  <Smartphone className="w-7 h-7" />
                </div>
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  No Mobile Devices Connected
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs">
                  Open Voltzity Mobile and connect using 1-tap Account Sync or the 6-digit PIN on the left.
                </p>
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-between pt-4 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-volt-400 shrink-0">
                      <Smartphone className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {connectedDevice.name}
                        </span>
                        <span
                          className={`whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider shrink-0 ${
                            connectedDevice.mode === 'account'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {connectedDevice.mode === 'account' ? 'Direct Account' : 'Temporary PIN'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
                        Connected at {connectedDevice.connected_at}
                      </div>
                    </div>
                  </div>

                  <GlassButton
                    size="sm"
                    variant="danger"
                    icon={<Unlink className="w-3.5 h-3.5" />}
                    onClick={handleDisconnect}
                    className="cursor-pointer text-xs shrink-0 whitespace-nowrap"
                  >
                    Disconnect
                  </GlassButton>
                </div>

                <div className="pt-3 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Session Lifetime:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {formatTimeRemaining(connectedDevice.expires_at)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </GlassCard>
    </div>
  );
};
