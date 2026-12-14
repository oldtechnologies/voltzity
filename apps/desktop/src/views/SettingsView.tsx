import React, { useState, useEffect } from 'react';
import {
  GlassCard,
  GlassButton,
  useTheme,
  TierBadge,
  LicenseTier,
  Logger,
  RamGauge,
  EditSubscriptionModal,
  isRoleSandboxVisible,
} from '@voltzity/ui';
import {
  Crown,
  Sparkles,
  Shield,
  Sun,
  Moon,
  Monitor,
  Pin,
  Globe,
  Check,
  Sliders,
  Zap,
  Code,
  Download,
  FileArchive,
  CheckCircle,
  Terminal,
  RefreshCw,
  X,
} from 'lucide-react';

/**
 * Props for SettingsView.
 */
export interface SettingsViewProps {
  /** Active license tier. */
  tier: LicenseTier;
  /** Active user role. */
  role: 'free' | 'pro' | 'developer' | 'admin';
  /** Base authenticated master role. */
  baseRole?: 'free' | 'pro' | 'developer' | 'admin';
  /** Whether the active session is an unauthenticated guest user. */
  isGuest?: boolean;
  /** Callback to trigger the Pro upgrade modal. */
  onOpenSubscription?: () => void;
  /** Callback to switch role (isolated for developer & admin). */
  onChangeRole?: (role: 'free' | 'pro' | 'developer' | 'admin') => void;
}

/**
 * Consolidated Settings page.
 * Merges Plan & Subscription details with Language, Appearance, Safety policies,
 * and an isolated Developer & Admin Role Sandbox.
 *
 * @param props - Entitlement info and upgrade handlers.
 * @returns Master consolidated Settings view.
 */
export const SettingsView: React.FC<SettingsViewProps> = ({
  tier,
  role,
  baseRole,
  isGuest = false,
  onOpenSubscription,
  onChangeRole,
}) => {
  const { theme, setTheme } = useTheme();
  const [selectedLanguage, setSelectedLanguage] = useState<string>('system');
  const [startAtLogin, setStartAtLogin] = useState<boolean>(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true);

  const isProActive = tier === 'Pro' || role === 'pro' || role === 'developer' || role === 'admin';
  /** Developer sandbox visibility: strictly guarded for authenticated developers and admins */
  const isSandboxVisible: boolean = isRoleSandboxVisible({
    isGuest,
    baseRole,
    hasChangeCallback: Boolean(onChangeRole),
  });

  /** Diagnostics export state */
  const [isExportingDiagnostics, setIsExportingDiagnostics] = useState<boolean>(false);
  const [diagnosticsSuccessPath, setDiagnosticsSuccessPath] = useState<string | null>(null);

  /** Subscription cancellation state */
  const [showCancelConfirm, setShowCancelConfirm] = useState<boolean>(false);
  const [cancelMessage, setCancelMessage] = useState<string | null>(null);

  /** Edit Subscription modal visibility state */
  const [isEditSubscriptionOpen, setIsEditSubscriptionOpen] = useState<boolean>(false);
  /** Auto-renewal active status */
  const [isAutoRenew, setIsAutoRenew] = useState<boolean>(true);
  /** Selected billing cycle frequency */
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  /** Active payment method display label */
  const [paymentMethod, setPaymentMethod] = useState<string>('Apple Pay (•••• 4242)');

  /** Safety Whitelist state */
  const [systemApps, setSystemApps] = useState<string[]>([
    'WindowServer',
    'loginwindow',
    'Finder',
    'Dock',
    'Terminal',
    'iTerm2',
    'SystemUIServer',
    'ControlCenter',
  ]);
  const [pinnedApps, setPinnedApps] = useState<string[]>([]);
  const [isAddingApp, setIsAddingApp] = useState<boolean>(false);
  const [newAppName, setNewAppName] = useState<string>('');
  const [whitelistMessage, setWhitelistMessage] = useState<string | null>(null);

  /** Software Update state */
  const [isCheckingUpdates, setIsCheckingUpdates] = useState<boolean>(false);
  const [updateInfo, setUpdateInfo] = useState<{
    current_version: string;
    latest_version: string;
    update_available: boolean;
    download_url: string | null;
    message: string;
  } | null>(null);

  useEffect(() => {
    const loadWhitelist = async () => {
      try {
        const { voltzService } = await import('../services/tauri/voltzService');
        const wl = await voltzService.getSafetyWhitelist();
        setSystemApps(wl.system_apps);
        setPinnedApps(wl.pinned_apps);
      } catch (err) {
        Logger.warn('SettingsView', `Failed to load safety whitelist: ${err}`);
      }
    };
    loadWhitelist();
  }, []);

  const handleAddWhitelistApp = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newAppName.trim();
    if (!trimmed) return;
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      const updated = await voltzService.addWhitelistApp(trimmed);
      setPinnedApps(updated);
      setNewAppName('');
      setIsAddingApp(false);
      setWhitelistMessage(`Added "${trimmed}" to safety whitelist.`);
      setTimeout(() => setWhitelistMessage(null), 3000);
    } catch (err) {
      setWhitelistMessage(`Failed to add app: ${String(err)}`);
    }
  };

  const handleRemoveWhitelistApp = async (appName: string) => {
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      const updated = await voltzService.removeWhitelistApp(appName);
      setPinnedApps(updated);
    } catch (err) {
      Logger.warn('SettingsView', `Failed to remove whitelist app: ${err}`);
    }
  };

  const handleCheckForUpdates = async () => {
    setIsCheckingUpdates(true);
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      const result = await voltzService.checkForUpdates();
      setUpdateInfo(result);
    } catch (err) {
      setUpdateInfo({
        current_version: '0.0.1',
        latest_version: '0.0.1',
        update_available: false,
        download_url: null,
        message: `Update check failed: ${String(err)}`,
      });
    } finally {
      setIsCheckingUpdates(false);
    }
  };

  const handleUpdateAndRestart = async () => {
    if (updateInfo?.download_url && typeof window !== 'undefined') {
      window.open(updateInfo.download_url, '_blank');
    }
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      await voltzService.restartApplication();
    } catch (err) {
      Logger.warn('SettingsView', `Restart failed: ${err}`);
    }
  };

  const handleCancelSubscription = () => {
    if (onChangeRole) {
      onChangeRole('free');
    }
    setShowCancelConfirm(false);
    setCancelMessage('Subscription cancelled. Auto-renewal has been turned off.');
    setTimeout(() => setCancelMessage(null), 4000);
  };

  /** Triggers native collection of logs and telemetry into a ZIP in ~/Downloads */
  const handleExportDiagnostics = async () => {
    setIsExportingDiagnostics(true);
    Logger.info('SettingsView', 'User triggered diagnostics ZIP export');
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const zipPath = await invoke<string>('export_diagnostics_zip');
      setDiagnosticsSuccessPath(zipPath);
      Logger.info('SettingsView', `Diagnostics exported successfully to ${zipPath}`);
    } catch (err: any) {
      Logger.error('SettingsView', `Diagnostics export failed: ${err}`);
    } finally {
      setIsExportingDiagnostics(false);
      setTimeout(() => setDiagnosticsSuccessPath(null), 8000);
    }
  };

  const languages = [
    { code: 'system', label: 'System Default (Auto-Detect)' },
    { code: 'en', label: 'English (US)' },
    { code: 'es', label: 'Español' },
    { code: 'fr', label: 'Français' },
    { code: 'de', label: 'Deutsch' },
    { code: 'ja', label: '日本語' },
    { code: 'zh', label: '中文 (简体)' },
  ];

  return (
    <div className="space-y-4 pb-8 pr-1">
      {/* 0. System Details Overview Card (Pinned Top) */}
      <GlassCard className="p-4 md:p-5 shrink-0">
        <div className="flex flex-col gap-3.5">
          {/* Tier 1: Circular System Gauge, Multi-Line Info & Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            {/* Left: Hardware / OS Gauge + Title, Status Tag & Description */}
            <div className="flex items-center gap-3.5 min-w-0">
              <RamGauge
                pressurePercentage={100}
                status="Normal"
                totalBytes={16 * 1024 ** 3}
                usedBytes={16 * 1024 ** 3}
                size={84}
                customCenterValue="ARM64"
              />
              <div className="min-w-0 flex flex-col justify-center">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    System Details
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20 shrink-0">
                    APPLE SILICON • ARM64
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Host: <strong className="text-emerald-600 dark:text-volt-400 font-mono text-sm">macOS Sequoia (Darwin 24.x)</strong>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1 sm:line-clamp-2">
                  Apple Silicon M-Series architecture with unified memory and System Integrity Protection active.
                </p>
              </div>
            </div>

            {/* Right: Diagnostics Export Action */}
            <div className="flex items-center shrink-0 justify-end">
              <GlassButton
                variant="volt"
                size="sm"
                className="w-40 h-9 justify-center text-center font-bold"
                icon={<Download className={`w-3.5 h-3.5 ${isExportingDiagnostics ? 'animate-bounce' : ''}`} />}
                onClick={handleExportDiagnostics}
                disabled={isExportingDiagnostics}
              >
                {isExportingDiagnostics ? 'Exporting...' : 'Diagnostics'}
              </GlassButton>
            </div>
          </div>

          {/* Tier 2: 4-Column Metric Grid Spanning Full Card Width */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs">
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Architecture</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                ARM64 Apple Silicon
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Kernel Release</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                Darwin 24.1.0
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Unified Memory</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                16.0 GB Unified RAM
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Security Status</span>
              <span className="font-bold text-emerald-600 dark:text-volt-400 text-xs font-mono block">
                SIP & APFS Protected
              </span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 1. Consolidated Subscription & Plan Details */}
      <GlassCard className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-500 fill-current" />
              Subscription & Plan Details
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Manage your plan, check unlocked features, and review billing status.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <TierBadge tier={tier} showDemoToggle={false} />
          </div>
        </div>

        {/* Current Plan Overview Card */}
        <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`p-2.5 rounded-xl ${
                isProActive
                  ? 'bg-amber-500/15 text-amber-500'
                  : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              {isProActive ? <Sparkles className="w-6 h-6" /> : <Shield className="w-6 h-6" />}
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{isProActive ? 'Voltzity Pro Member' : 'Voltzity Free Plan'}</span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-volt-400 font-bold">
                  {role}
                </span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isProActive
                  ? 'All features unlocked: Auto-Pilot automation, project cleaners, and phone remote sync.'
                  : 'Basic memory and process controls unlocked. Pro adds background automation ($0.99/mo or $9.99/yr).'}
              </div>
            </div>
          </div>

          {isProActive ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsEditSubscriptionOpen(true)}
                className="w-20 h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center justify-center text-center whitespace-nowrap"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setShowCancelConfirm(true)}
                className="w-20 h-8 rounded-xl border border-rose-300 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center text-center whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenSubscription}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 text-xs font-bold transition-all shadow-md shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Get Pro ($0.99/mo)</span>
            </button>
          )}
        </div>

        {/* Pro Upcoming Subscription & Billing Metadata */}
        {isProActive && (
          <div className="mt-3.5 pt-3.5 border-t border-slate-200/80 dark:border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
              <span className="text-slate-500 dark:text-slate-400 text-[10px]">Next Billing Date</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono text-xs">Dec 18, 2026</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
              <span className="text-slate-500 dark:text-slate-400 text-[10px]">Billing Cycle</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono text-xs">
                {billingCycle === 'monthly' ? '$0.99 / Monthly' : '$9.99 / Annual'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
              <span className="text-slate-500 dark:text-slate-400 text-[10px]">Payment Method</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono text-xs truncate" title={paymentMethod}>
                {paymentMethod}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
              <span className="text-slate-500 dark:text-slate-400 text-[10px]">Auto-Renewal</span>
              <span
                className={`font-bold font-mono text-xs ${
                  isAutoRenew ? 'text-emerald-600 dark:text-volt-400' : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {isAutoRenew ? 'Active' : 'Paused'}
              </span>
            </div>
          </div>
        )}

        {/* Cancellation Confirmation Box */}
        {showCancelConfirm && (
          <div className="mt-4 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
            <div>
              <h4 className="text-xs font-bold text-rose-900 dark:text-rose-300">
                Are you sure you want to cancel your Voltzity Pro subscription?
              </h4>
              <p className="text-[11px] text-rose-700 dark:text-rose-400 mt-0.5">
                Auto-renewal will be turned off. You will retain Pro features until Dec 18, 2026.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
              >
                Keep Subscription
              </button>
              <button
                type="button"
                onClick={handleCancelSubscription}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        )}

        {/* Cancellation Message Toast */}
        {cancelMessage && (
          <div className="mt-3 p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{cancelMessage}</span>
          </div>
        )}
      </GlassCard>

      {/* 2. General Preferences */}
      <GlassCard className="p-6">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-200 dark:border-white/10">
          <Sliders className="w-5 h-5 text-emerald-600 dark:text-volt-400" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              General Preferences
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure system startup, background execution, and desktop notifications.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Launch Voltzity at Login
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Start automatically in the macOS menu bar to keep memory optimized.
              </div>
            </div>
            <button
              onClick={() => setStartAtLogin(!startAtLogin)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                startAtLogin ? 'bg-emerald-600 dark:bg-volt-400' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200 ${
                  startAtLogin ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Memory Relief Notifications
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Notify when memory is purged or heavy background apps are hibernated.
              </div>
            </div>
            <button
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                notificationsEnabled ? 'bg-emerald-600 dark:bg-volt-400' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200 ${
                  notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </GlassCard>

      {/* 3. Language & Regional Settings */}
      <GlassCard className="p-6">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-200 dark:border-white/10">
          <Globe className="w-5 h-5 text-emerald-600 dark:text-volt-400" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Language & Region
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select your preferred language. Voltzity matches your macOS system language by default.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => setSelectedLanguage(lang.code)}
              className={`p-3 rounded-xl border text-left text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                selectedLanguage === lang.code
                  ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                  : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              <span>{lang.label}</span>
              {selectedLanguage === lang.code && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* 4. Theme Selection */}
      <GlassCard className="p-6">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
          Theme & Appearance
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Choose between crisp Light mode, signature Dark mode, or automatic System switching.
        </p>

        <div className="grid grid-cols-3 gap-3">
          {[
            {
              mode: 'system',
              label: 'System',
              icon: <Monitor className="w-4 h-4 text-sky-500" />,
            },
            {
              mode: 'light',
              label: 'Light',
              icon: <Sun className="w-4 h-4 text-emerald-600" />,
            },
            {
              mode: 'dark',
              label: 'Dark',
              icon: <Moon className="w-4 h-4 text-emerald-600 dark:text-volt-400" />,
            },
          ].map((item) => (
            <button
              key={item.mode}
              onClick={() => setTheme(item.mode as any)}
              className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
                theme === item.mode
                  ? 'bg-slate-900 text-white shadow-md dark:bg-volt-400/15 dark:border-volt-400 dark:text-white dark:shadow-volt'
                  : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* 5. Protected Apps Whitelist Policy */}
      <GlassCard className="p-6">
        <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-white/10 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Safety Whitelist & Protected Apps
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              These system processes and pinned apps are never paused or touched during memory cleaning.
            </p>
          </div>
          <GlassButton
            size="sm"
            variant="secondary"
            icon={<Pin className="w-3.5 h-3.5" />}
            onClick={() => setIsAddingApp((prev) => !prev)}
          >
            {isAddingApp ? 'Cancel' : 'Add App'}
          </GlassButton>
        </div>

        {isAddingApp && (
          <form onSubmit={handleAddWhitelistApp} className="mb-4 flex items-center gap-2">
            <input
              type="text"
              value={newAppName}
              onChange={(e) => setNewAppName(e.target.value)}
              placeholder="Enter application name (e.g. Xcode, Docker, Spotify)"
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:focus:ring-volt-400"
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
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-1"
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
              className="px-3 py-2 rounded-lg bg-emerald-50/60 dark:bg-volt-400/10 border border-emerald-500/30 dark:border-volt-400/30 flex items-center justify-between gap-1"
            >
              <span className="truncate font-semibold">{proc}</span>
              <button
                type="button"
                onClick={() => handleRemoveWhitelistApp(proc)}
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

      {/* 6. Diagnostics, Debugging Logs & Export (All Users) */}
      <GlassCard className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileArchive className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
              System Diagnostics & Debugging Logs
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Collect full application logs, telemetry history, system vitals, and environment details for troubleshooting.
            </p>
          </div>

          <GlassButton
            size="sm"
            variant="volt"
            disabled={isExportingDiagnostics}
            onClick={handleExportDiagnostics}
            icon={<Download className={`w-3.5 h-3.5 ${isExportingDiagnostics ? 'animate-bounce' : ''}`} />}
            className="shrink-0"
          >
            {isExportingDiagnostics ? 'Generating ZIP...' : 'Download Diagnostics (ZIP)'}
          </GlassButton>
        </div>

        {diagnosticsSuccessPath && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
            <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-volt-400 shrink-0" />
            <div className="truncate">
              Diagnostics bundle saved: <strong className="font-mono">{diagnosticsSuccessPath}</strong>
            </div>
          </div>
        )}

        <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-4 h-4 text-slate-400" />
            <div>
              <div className="text-slate-800 dark:text-slate-200 font-bold">Active Log File Destination</div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">~/Library/Logs/Voltzity/voltzity.log</div>
            </div>
          </div>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-volt-400 font-bold shrink-0">
            Rolling Log Active
          </span>
        </div>
      </GlassCard>

      {/* 7. Isolated Role Switcher (Strictly for DEVELOPER & ADMIN Roles, Persists during Test) */}
      {isSandboxVisible && onChangeRole && (
        <GlassCard className="p-6 border-2 border-purple-500/30 dark:border-purple-400/30 bg-purple-50/20 dark:bg-purple-950/10">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10 mb-4">
            <div className="flex items-center gap-2.5">
              <Code className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Role Switch Sandbox
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Switch account tier to test feature gating, Auto-Pilot locks, and upgrade flows.
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-700 dark:text-purple-300 font-bold">
              Current: {role}
            </span>
          </div>

          <div className={baseRole === 'admin' ? 'grid grid-cols-2 sm:grid-cols-4 gap-3' : 'grid grid-cols-1 sm:grid-cols-3 gap-3'}>
            {(baseRole === 'admin'
              ? (['free', 'pro', 'developer', 'admin'] as const)
              : (['free', 'pro', 'developer'] as const)
            ).map((r) => (
              <button
                key={r}
                onClick={() => onChangeRole(r)}
                className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                  role === r
                    ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-black shadow-md'
                    : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-purple-400 font-semibold'
                }`}
              >
                <div className="text-xs uppercase font-bold">{r}</div>
                <div className="text-[10px] opacity-75 mt-0.5">
                  {r === 'free'
                    ? 'Standard User'
                    : r === 'pro'
                    ? '$0.99/mo Pro Plan'
                    : r === 'developer'
                    ? 'Developer Access'
                    : 'Master Admin'}
                </div>
              </button>
            ))}
          </div>
        </GlassCard>
      )}

      {/* 8. Software Updates (Last Section) */}
      <GlassCard className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <RefreshCw className={`w-4 h-4 text-emerald-600 dark:text-volt-400 ${isCheckingUpdates ? 'animate-spin' : ''}`} />
              Check for Updates
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Current version: <span className="font-mono font-semibold">v{updateInfo?.current_version ?? '0.0.1'}</span>
              {updateInfo ? ` • ${updateInfo.message}` : ' • Check for the latest Voltzity Desktop release.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {updateInfo?.update_available && (
              <GlassButton
                size="sm"
                variant="volt"
                onClick={handleUpdateAndRestart}
                icon={<Download className="w-3.5 h-3.5" />}
              >
                Update & Restart
              </GlassButton>
            )}
            <GlassButton
              size="sm"
              variant={updateInfo?.update_available ? 'secondary' : 'volt'}
              disabled={isCheckingUpdates}
              onClick={handleCheckForUpdates}
              icon={<RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdates ? 'animate-spin' : ''}`} />}
            >
              {isCheckingUpdates ? 'Checking...' : 'Check for Updates'}
            </GlassButton>
          </div>
        </div>
      </GlassCard>

      {/* Edit Subscription Preferences Modal */}
      <EditSubscriptionModal
        isOpen={isEditSubscriptionOpen}
        isAutoRenew={isAutoRenew}
        billingCycle={billingCycle}
        paymentMethod={paymentMethod}
        onClose={() => setIsEditSubscriptionOpen(false)}
        onSave={(details) => {
          setIsAutoRenew(details.isAutoRenew);
          setBillingCycle(details.billingCycle);
          setPaymentMethod(details.paymentMethod);
          setCancelMessage(
            `Subscription updated: Auto-renewal ${details.isAutoRenew ? 'Active' : 'Paused'}, ${details.billingCycle === 'monthly' ? '$0.99/mo' : '$9.99/yr'} via ${details.paymentMethod}.`
          );
          setTimeout(() => setCancelMessage(null), 5000);
        }}
      />
    </div>
  );
};
