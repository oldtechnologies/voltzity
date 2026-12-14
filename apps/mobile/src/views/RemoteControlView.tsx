import React, { useState } from 'react';
import { GlassCard, GlassButton, StatusIndicator } from '@voltzity/ui';
import {
  Zap,
  Pause,
  CheckCircle2,
  Unlink,
  AlertCircle,
  KeyRound,
  ShieldCheck,
  Clock,
  Radio,
  Smartphone,
  Lock,
  Crown,
} from 'lucide-react';
import { useMobileSync } from '../context/MobileSyncContext';

/**
 * Props for the RemoteControlView component.
 */
export interface RemoteControlViewProps {
  /** Whether the active user holds Pro entitlement. */
  isPro?: boolean;
  /** Callback triggered when a non-Pro user clicks any locked control. */
  onUpgrade?: () => void;
}

/**
 * Mobile Sync & Desktop Remote Companion View.
 * Provides dual pairing options (Account Direct Connect vs Temporary PIN),
 * live telemetry reflection from desktop host, and one-way remote optimization triggers.
 *
 * @param props - Entitlement tier indicator and upgrade callback.
 * @returns Remote companion component.
 */
export const RemoteControlView: React.FC<RemoteControlViewProps> = ({ isPro = false, onUpgrade }) => {
  const {
    connectMode,
    setConnectMode,
    isPaired,
    isConnecting,
    pairedMode,
    expiresAt,
    desktopId,
    desktopRamPressure,
    desktopCpuPercent,
    desktopBatteryPercent,
    actionNotice,
    errorMessage,
    isTriggering,
    initiateConnection,
    handleRemoteTrigger,
    disconnect,
  } = useMobileSync();

  /** Local 1-second epoch ticker active only while a temporary pairing expiration is displayed. */
  const [currentEpoch, setCurrentEpoch] = useState<number>(() => Math.floor(Date.now() / 1000));

  React.useEffect(() => {
    if (!isPaired || expiresAt === null) return;
    const timer = setInterval(() => {
      setCurrentEpoch(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [isPaired, expiresAt]);

  /** 6-digit PIN input value during manual handshake */
  const [pinInput, setPinInput] = useState<string>('');

  /**
   * Intercepts any interaction inside the sync surface when locked behind Pro.
   *
   * @param e - Mouse click event.
   * @returns void
   */
  const handleLockedInteraction = (e: React.MouseEvent): void => {
    if (isPro) return;
    e.preventDefault();
    e.stopPropagation();
    if (onUpgrade) onUpgrade();
  };

  /**
   * Handles 1-tap Account Direct Connect.
   *
   * @returns void
   */
  const handleAccountConnect = (): void => {
    if (!isPro) {
      if (onUpgrade) onUpgrade();
      return;
    }
    initiateConnection('account');
  };

  /**
   * Handles PIN form submission.
   *
   * @param e - Form submit event.
   * @returns void
   */
  const handlePinSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!isPro) {
      if (onUpgrade) onUpgrade();
      return;
    }
    const cleaned: string = pinInput.replace(/\s+/g, '');
    if (cleaned.length < 6) {
      return;
    }
    initiateConnection('pin', cleaned);
  };

  /** Formats remaining session expiration seconds */
  const formatExpiration = (): string => {
    if (!expiresAt) return 'Permanent (Account Sync)';
    const remaining: number = expiresAt - currentEpoch;
    if (remaining <= 0) return 'Session Expired';
    if (remaining < 60) return `${remaining}s left`;
    if (remaining < 3600) return `${Math.floor(remaining / 60)}m ${remaining % 60}s left`;
    const days: number = Math.floor(remaining / 86400);
    const hours: number = Math.floor((remaining % 86400) / 3600);
    if (days > 0) return `${days}d ${hours}h left`;
    return `${hours}h ${Math.floor((remaining % 3600) / 60)}m left`;
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Pro Lock Upsell Banner */}
      {!isPro && (
        <div
          onClick={handleLockedInteraction}
          className="p-4 rounded-xl bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-transparent border border-amber-500/30 flex items-center justify-between gap-3 shadow-sm cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>Mobile Sync is PRO Only</span>
                <Crown className="w-3.5 h-3.5 text-amber-500 fill-current" />
              </h4>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                Remote desktop pairing and telemetry require a Voltzity account with Pro entitlement ($0.99/mo).
              </p>
            </div>
          </div>
          {onUpgrade && (
            <button
              type="button"
              onClick={handleLockedInteraction}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 text-xs font-bold transition-all shadow-md shrink-0 cursor-pointer"
            >
              Unlock PRO
            </button>
          )}
        </div>
      )}

      {/* View Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
            Mobile Sync & Remote Control
            {!isPro && (
              <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 dark:bg-volt-400/20 text-emerald-700 dark:text-volt-400 border border-emerald-500/20 dark:border-volt-400/30 flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" /> PRO Only
              </span>
            )}
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Synchronize with your PC/Mac to remotely trigger RAM compaction and tab throttling.
          </p>
        </div>

        {isPaired && isPro && (
          <button
            type="button"
            onClick={disconnect}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
            title="Disconnect Desktop"
          >
            <Unlink className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Action Notification Banner */}
      {actionNotice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Error Message Banner */}
      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div onClickCapture={handleLockedInteraction} className={!isPro ? 'cursor-pointer select-none opacity-75' : undefined}>
      {!isPaired ? (
        <div className="space-y-3">
          {/* Connection Mode Selector Pill Bar */}
          <div className="flex p-1 rounded-xl bg-slate-200/70 dark:bg-white/5 border border-slate-300/80 dark:border-white/10">
            <button
              type="button"
              onClick={() => setConnectMode('account')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                connectMode === 'account'
                  ? 'bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Account Sync</span>
            </button>

            <button
              type="button"
              onClick={() => setConnectMode('pin')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                connectMode === 'pin'
                  ? 'bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Temporary PIN</span>
            </button>
          </div>

          {/* Mode A: Account Direct Connect */}
          {connectMode === 'account' && (
            <GlassCard glow="volt" className="p-4 space-y-3.5">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-1">
                  Connect via Shared Account
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Instant, persistent connection when both your phone and desktop are signed in with the same Voltzity account.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/90 dark:border-white/10 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-volt-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-900 dark:text-white block">
                    {(() => {
                      if (typeof window !== 'undefined') {
                        try {
                          const storedUser = localStorage.getItem('voltzity_user_profile');
                          if (storedUser) {
                            const parsed = JSON.parse(storedUser);
                            if (parsed.email) return parsed.email;
                            if (parsed.username && parsed.username !== 'guest') return `${parsed.username}@voltzity.com`;
                          }
                        } catch {}
                      }
                      return 'admin@voltzity.com';
                    })()}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-mono">
                    Direct Cloud Sync
                  </span>
                </div>
              </div>

              <GlassButton
                variant="volt"
                size="sm"
                className="w-full h-9 text-xs font-bold justify-center cursor-pointer"
                onClick={handleAccountConnect}
                disabled={isConnecting}
              >
                {isConnecting ? 'Connecting to Desktop...' : 'Connect with Account'}
              </GlassButton>
            </GlassCard>
          )}

          {/* Mode B: Temporary PIN Connect */}
          {connectMode === 'pin' && (
            <GlassCard glow="volt" className="p-4 space-y-3.5">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-1">
                  Connect via Temporary PIN
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Enter the 6-digit sync code displayed in your desktop Voltzity Mobile Sync tab. Session duration is controlled by desktop settings.
                </p>
              </div>

              <form onSubmit={handlePinSubmit} className="space-y-3">
                <div>
                  <input
                    type="text"
                    maxLength={7}
                    placeholder="e.g. 482 019"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    className="w-full text-center text-xl font-mono font-bold tracking-widest p-2.5 rounded-xl bg-slate-100 dark:bg-black/50 border border-slate-200 dark:border-white/10 text-emerald-600 dark:text-volt-400 focus:outline-none focus:border-emerald-500 dark:focus:border-volt-400"
                  />
                </div>

                <GlassButton
                  variant="volt"
                  size="sm"
                  className="w-full h-9 text-xs font-bold justify-center cursor-pointer"
                  disabled={isConnecting || pinInput.replace(/\s+/g, '').length < 6}
                >
                  {isConnecting ? 'Handshaking...' : 'Pair Device'}
                </GlassButton>
              </form>
            </GlassCard>
          )}
        </div>
      ) : (
        /* Connected Control Deck */
        <div className="space-y-4 animate-fade-in">
          {/* Active Session Status Card */}
          <GlassCard className="p-4 space-y-3 border-emerald-500/40 dark:border-volt-400/30">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-white/10">
              <div className="flex items-center gap-2">
                <StatusIndicator status="online" />
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Paired: {desktopId}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${
                    pairedMode === 'account'
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20'
                  }`}
                >
                  {pairedMode === 'account' ? 'Account Sync' : 'Temporary PIN'}
                </span>
                <span className="flex items-center gap-1 text-[9px] text-emerald-600 dark:text-volt-400 font-mono font-bold">
                  <Radio className="w-2.5 h-2.5 animate-pulse" />
                  LIVE
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Session Validity:
              </span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {formatExpiration()}
              </span>
            </div>

            {/* Desktop Telemetry Mirror (Battery, CPU, Memory — ascending) */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-center">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium">Host Battery</span>
                <span className="text-xs font-bold font-mono text-slate-900 dark:text-white block mt-0.5">
                  {desktopBatteryPercent}%
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-center">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium">Desktop CPU</span>
                <span className="text-xs font-bold font-mono text-slate-900 dark:text-white block mt-0.5">
                  {desktopCpuPercent}%
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-center">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium">Desktop RAM</span>
                <span className="text-xs font-bold font-mono text-emerald-600 dark:text-volt-400 block mt-0.5">
                  {desktopRamPressure}%
                </span>
              </div>
            </div>
          </GlassCard>

          {/* One-Way Desktop Remote Action Triggers */}
          <GlassCard glow="volt" className="p-4 space-y-3">
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                Remote Desktop Actions
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Trigger optimization commands directly on your PC/Mac from your phone.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <GlassButton
                variant="volt"
                size="sm"
                icon={<Zap className="w-4 h-4" />}
                className="w-full h-11 text-xs font-bold justify-center cursor-pointer"
                disabled={isTriggering}
                onClick={() => handleRemoteTrigger('PurgeRam')}
              >
                {isTriggering ? 'Executing on Desktop...' : 'Purge Desktop RAM Cache'}
              </GlassButton>

              <GlassButton
                variant="secondary"
                size="sm"
                icon={<Pause className="w-4 h-4" />}
                className="w-full h-10 text-xs font-semibold justify-center cursor-pointer"
                disabled={isTriggering}
                onClick={() => handleRemoteTrigger('SleepTabs')}
              >
                Sleep Background Chrome/Safari Tabs
              </GlassButton>
            </div>
          </GlassCard>
        </div>
      )}
      </div>
    </div>
  );
};
