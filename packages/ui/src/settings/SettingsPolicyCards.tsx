import React, { useState } from 'react';
import {
  Shield,
  Pin,
  X,
  FileArchive,
  Download,
  CheckCircle,
  Terminal,
  Code,
  RefreshCw,
} from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { GlassButton } from '../components/GlassButton';
import { ROLE_SANDBOX_DESCRIPTIONS } from './settingsConstants';
import type { SettingsRole, UpdateCheckResult } from './settingsTypes';

/** Props for SafetyWhitelistCard. */
export interface SafetyWhitelistCardProps {
  /** Immutable OS/system process names. */
  systemApps: string[];
  /** User-pinned process names. */
  pinnedApps: string[];
  /** Optional status banner message. */
  whitelistMessage?: string | null;
  /** Callback to pin a new app name. */
  onAddApp: (appName: string) => Promise<void> | void;
  /** Callback to unpin an app name. */
  onRemoveApp: (appName: string) => Promise<void> | void;
}

/**
 * Safety Whitelist & Protected Apps card shared by Desktop and Mobile.
 */
export const SafetyWhitelistCard: React.FC<SafetyWhitelistCardProps> = ({
  systemApps,
  pinnedApps,
  whitelistMessage,
  onAddApp,
  onRemoveApp,
}) => {
  const [isAddingApp, setIsAddingApp] = useState<boolean>(false);
  const [newAppName, setNewAppName] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const trimmed = newAppName.trim();
    if (!trimmed) return;
    await onAddApp(trimmed);
    setNewAppName('');
    setIsAddingApp(false);
  };

  return (
    <GlassCard className="p-4 sm:p-6">
      <div className="flex justify-between items-start sm:items-center gap-2 pb-4 border-b border-slate-200 dark:border-white/10 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Safety Whitelist & Protected Apps
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            These system processes and pinned apps are never paused or touched during memory cleaning.
          </p>
        </div>
        <GlassButton
          size="sm"
          variant="secondary"
          icon={<Pin className="w-3.5 h-3.5" />}
          onClick={() => setIsAddingApp((prev) => !prev)}
          className="shrink-0"
        >
          {isAddingApp ? 'Cancel' : 'Add App'}
        </GlassButton>
      </div>

      {isAddingApp && (
        <form onSubmit={handleSubmit} className="mb-4 flex items-center gap-2">
          <input
            type="text"
            value={newAppName}
            onChange={(e) => setNewAppName(e.target.value)}
            placeholder="Enter application name (e.g. Xcode, Docker, Spotify)"
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:focus:ring-volt-400"
            autoFocus
          />
          <GlassButton type="submit" size="sm" variant="volt" disabled={!newAppName.trim()}>
            Save App
          </GlassButton>
        </form>
      )}

      {whitelistMessage && (
        <div className="mb-3 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
          {whitelistMessage}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono text-slate-700 dark:text-slate-300">
        {systemApps.map((proc) => (
          <div
            key={`sys-${proc}`}
            className="px-2.5 sm:px-3 py-2 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-1"
          >
            <span className="truncate">{proc}</span>
            <span className="text-[10px] text-emerald-600 dark:text-volt-400 font-bold uppercase shrink-0">
              System
            </span>
          </div>
        ))}
        {pinnedApps.map((proc) => (
          <div
            key={`pin-${proc}`}
            className="px-2.5 sm:px-3 py-2 rounded-lg bg-emerald-50/60 dark:bg-volt-400/10 border border-emerald-500/30 dark:border-volt-400/30 flex items-center justify-between gap-1"
          >
            <span className="truncate font-semibold">{proc}</span>
            <button
              type="button"
              onClick={() => onRemoveApp(proc)}
              title={`Remove ${proc} from whitelist`}
              className="text-[10px] text-slate-500 hover:text-rose-500 cursor-pointer shrink-0 flex items-center gap-0.5"
            >
              <span className="uppercase font-bold text-emerald-700 dark:text-volt-400">Pinned</span>
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </GlassCard>
  );
};

/** Props for DiagnosticsLogsCard. */
export interface DiagnosticsLogsCardProps {
  /** Platform log file path string. */
  logPath: string;
  /** True while diagnostics ZIP is generating. */
  isExporting: boolean;
  /** Saved ZIP path when export completes. */
  successPath: string | null;
  /** Export trigger callback. */
  onExport: () => void;
}

/**
 * System Diagnostics & Debugging Logs card shared by Desktop and Mobile.
 */
export const DiagnosticsLogsCard: React.FC<DiagnosticsLogsCardProps> = ({
  logPath,
  isExporting,
  successPath,
  onExport,
}) => (
  <GlassCard className="p-4 sm:p-6">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-slate-200 dark:border-white/10 mb-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileArchive className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
          System Diagnostics & Debugging Logs
        </h3>
        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Collect full application logs, telemetry history, system vitals, and environment details for troubleshooting.
        </p>
      </div>

      <GlassButton
        size="sm"
        variant="volt"
        disabled={isExporting}
        onClick={onExport}
        icon={<Download className={`w-3.5 h-3.5 ${isExporting ? 'animate-bounce' : ''}`} />}
        className="shrink-0 self-start sm:self-center"
      >
        {isExporting ? 'Generating ZIP...' : 'Download Diagnostics (ZIP)'}
      </GlassButton>
    </div>

    {successPath && (
      <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2 shadow-sm">
        <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-volt-400 shrink-0" />
        <div className="truncate">
          Diagnostics bundle saved: <strong className="font-mono">{successPath}</strong>
        </div>
      </div>
    )}

    <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <Terminal className="w-4 h-4 text-slate-400 shrink-0" />
        <div className="min-w-0">
          <div className="text-slate-800 dark:text-slate-200 font-bold">Active Log File Destination</div>
          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">{logPath}</div>
        </div>
      </div>
      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-volt-400 font-bold shrink-0 self-start sm:self-center">
        Rolling Log Active
      </span>
    </div>
  </GlassCard>
);

/** Props for RoleSandboxCard. */
export interface RoleSandboxCardProps {
  /** Active role tier. */
  role: SettingsRole;
  /** Base permanent user role. */
  baseRole?: SettingsRole;
  /** Role switch callback. */
  onChangeRole: (role: SettingsRole) => void;
}

/**
 * Isolated Role Switch Sandbox card for authenticated developer/admin accounts.
 */
export const RoleSandboxCard: React.FC<RoleSandboxCardProps> = ({
  role,
  baseRole,
  onChangeRole,
}) => {
  const roles: readonly SettingsRole[] =
    baseRole === 'admin' ? ['free', 'pro', 'developer', 'admin'] : ['free', 'pro', 'developer'];

  return (
    <GlassCard className="p-4 sm:p-6 border-2 border-purple-500/30 dark:border-purple-400/30 bg-purple-50/20 dark:bg-purple-950/10">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10 mb-4">
        <div className="flex items-center gap-2.5">
          <Code className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 dark:text-purple-400" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Role Switch Sandbox</h3>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              Switch account tier to test feature gating, Auto-Pilot locks, and upgrade flows.
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-700 dark:text-purple-300 font-bold shrink-0">
          Current: {role}
        </span>
      </div>

      <div className={baseRole === 'admin' ? 'grid grid-cols-2 sm:grid-cols-4 gap-2.5' : 'grid grid-cols-3 gap-2.5'}>
        {roles.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => onChangeRole(r)}
            className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
              role === r
                ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-black shadow-md'
                : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-purple-400 font-semibold'
            }`}
          >
            <div className="text-xs uppercase font-bold">{r}</div>
            <div className="text-[10px] opacity-75 mt-0.5">{ROLE_SANDBOX_DESCRIPTIONS[r]}</div>
          </button>
        ))}
      </div>
    </GlassCard>
  );
};

/** Props for SoftwareUpdatesCard. */
export interface SoftwareUpdatesCardProps {
  /** Release channel label (e.g., "Voltzity Desktop release"). */
  releaseChannelLabel: string;
  /** True while checking for updates. */
  isCheckingUpdates: boolean;
  /** Latest update check result if available. */
  updateInfo: UpdateCheckResult | null;
  /** Check for updates callback. */
  onCheckForUpdates: () => void;
  /** Optional update & restart callback when update_available is true. */
  onUpdateAndRestart?: () => void;
}

/**
 * Software Updates card shared by Desktop and Mobile.
 */
export const SoftwareUpdatesCard: React.FC<SoftwareUpdatesCardProps> = ({
  releaseChannelLabel,
  isCheckingUpdates,
  updateInfo,
  onCheckForUpdates,
  onUpdateAndRestart,
}) => (
  <GlassCard className="p-4 sm:p-6">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <RefreshCw className={`w-4 h-4 text-emerald-600 dark:text-volt-400 ${isCheckingUpdates ? 'animate-spin' : ''}`} />
          Check for Updates
        </h3>
        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Current version: <span className="font-mono font-semibold">v{updateInfo?.current_version ?? '0.0.1'}</span>
          {updateInfo ? ` • ${updateInfo.message}` : ` • Check for the latest ${releaseChannelLabel}.`}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
        {updateInfo?.update_available && onUpdateAndRestart && (
          <GlassButton
            size="sm"
            variant="volt"
            onClick={onUpdateAndRestart}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Update & Restart
          </GlassButton>
        )}
        <GlassButton
          size="sm"
          variant={updateInfo?.update_available ? 'secondary' : 'volt'}
          disabled={isCheckingUpdates}
          onClick={onCheckForUpdates}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdates ? 'animate-spin' : ''}`} />}
        >
          {isCheckingUpdates ? 'Checking...' : 'Check for Updates'}
        </GlassButton>
      </div>
    </div>
  </GlassCard>
);
