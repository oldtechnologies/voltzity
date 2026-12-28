import React, { useState, useEffect, useRef } from 'react';
import {
  LicenseTier,
  Logger,
  EditSubscriptionModal,
  isRoleSandboxVisible,
  SystemDetailsCard,
  SubscriptionDetailsCard,
  GeneralPreferencesCard,
  LanguageRegionCard,
  ThemeAppearanceCard,
  SafetyWhitelistCard,
  DiagnosticsLogsCard,
  RoleSandboxCard,
  SoftwareUpdatesCard,
  type SettingsPlatformInfo,
  type UpdateCheckResult,
} from '@voltzity/ui';

/** Platform metadata for Desktop macOS host. */
const DESKTOP_PLATFORM: SettingsPlatformInfo = {
  badge: 'APPLE SILICON • ARM64',
  hostLabel: 'macOS Sequoia (Darwin 24.x)',
  description: 'Apple Silicon M-Series architecture with unified memory and System Integrity Protection active.',
  gaugeCenter: 'ARM64',
  totalRamBytes: 16 * 1024 ** 3,
  metrics: [
    { label: 'Architecture', value: 'ARM64 Apple Silicon' },
    { label: 'Kernel Release', value: 'Darwin 24.1.0' },
    { label: 'Unified Memory', value: '16.0 GB Unified RAM' },
    { label: 'Security Status', value: 'SIP & APFS Protected', highlight: true },
  ],
  logPath: '~/Library/Logs/Voltzity/voltzity.log',
  defaultPaymentMethod: 'Apple Pay (•••• 4242)',
  releaseChannelLabel: 'Voltzity Desktop release.',
};

/** Default protected macOS system processes. */
const DEFAULT_SYSTEM_APPS = [
  'WindowServer',
  'loginwindow',
  'Finder',
  'Dock',
  'Terminal',
  'iTerm2',
  'SystemUIServer',
  'ControlCenter',
];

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
 * Desktop consolidated Settings view powered by shared @voltzity/ui cards
 * and Tauri native IPC adapters.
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
  const [selectedLanguage, setSelectedLanguage] = useState<string>('system');
  const [startAtLogin, setStartAtLogin] = useState<boolean>(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true);

  const isProActive = tier === 'Pro' || role === 'pro' || role === 'developer' || role === 'admin';
  const isSandboxVisible: boolean = isRoleSandboxVisible({
    isGuest,
    baseRole,
    hasChangeCallback: Boolean(onChangeRole),
  });

  const [isExportingDiagnostics, setIsExportingDiagnostics] = useState<boolean>(false);
  const [diagnosticsSuccessPath, setDiagnosticsSuccessPath] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState<boolean>(false);
  const [cancelMessage, setCancelMessage] = useState<string | null>(null);
  const [isEditSubscriptionOpen, setIsEditSubscriptionOpen] = useState<boolean>(false);
  const [isAutoRenew, setIsAutoRenew] = useState<boolean>(true);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [paymentMethod, setPaymentMethod] = useState<string>(DESKTOP_PLATFORM.defaultPaymentMethod);

  const [systemApps, setSystemApps] = useState<string[]>(DEFAULT_SYSTEM_APPS);
  const [pinnedApps, setPinnedApps] = useState<string[]>([]);
  const [whitelistMessage, setWhitelistMessage] = useState<string | null>(null);

  const [isCheckingUpdates, setIsCheckingUpdates] = useState<boolean>(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const pendingUpdateRef = useRef<{ downloadAndInstall: () => Promise<void> } | null>(null);

  useEffect(() => {
    const loadWhitelist = async (): Promise<void> => {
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

  const handleAddWhitelistApp = async (appName: string): Promise<void> => {
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      const updated = await voltzService.addWhitelistApp(appName);
      setPinnedApps(updated);
      setWhitelistMessage(`Added "${appName}" to safety whitelist.`);
      setTimeout(() => setWhitelistMessage(null), 3000);
    } catch (err) {
      setWhitelistMessage(`Failed to add app: ${String(err)}`);
    }
  };

  const handleRemoveWhitelistApp = async (appName: string): Promise<void> => {
    try {
      const { voltzService } = await import('../services/tauri/voltzService');
      const updated = await voltzService.removeWhitelistApp(appName);
      setPinnedApps(updated);
    } catch (err) {
      Logger.warn('SettingsView', `Failed to remove whitelist app: ${err}`);
    }
  };

  const handleCheckForUpdates = async (): Promise<void> => {
    setIsCheckingUpdates(true);
    pendingUpdateRef.current = null;
    try {
      const { check } = await import('@tauri-apps/plugin-updater');
      const update = await check();
      if (update) {
        pendingUpdateRef.current = update;
        setUpdateInfo({
          current_version: update.currentVersion,
          latest_version: update.version,
          update_available: true,
          download_url: `https://github.com/oldtechnologies/voltzity/releases/tag/v${update.version}`,
          message: `Update v${update.version} is available (current v${update.currentVersion}). Ready for 1-click install.`,
        });
        return;
      }
      const { voltzService } = await import('../services/tauri/voltzService');
      const fallback = await voltzService.checkForUpdates();
      setUpdateInfo(fallback);
    } catch (err) {
      try {
        const { voltzService } = await import('../services/tauri/voltzService');
        setUpdateInfo(await voltzService.checkForUpdates());
      } catch {
        setUpdateInfo({
          current_version: '0.0.1',
          latest_version: '0.0.1',
          update_available: false,
          download_url: null,
          message: `Update check failed: ${String(err)}`,
        });
      }
    } finally {
      setIsCheckingUpdates(false);
    }
  };

  const handleUpdateAndRestart = async (): Promise<void> => {
    if (pendingUpdateRef.current) {
      try {
        await pendingUpdateRef.current.downloadAndInstall();
        const { voltzService } = await import('../services/tauri/voltzService');
        await voltzService.restartApplication();
        return;
      } catch (err) {
        Logger.error('SettingsView', `1-click update failed: ${String(err)}`);
        setUpdateInfo((prev) =>
          prev ? { ...prev, message: `Auto-update failed: ${String(err)}` } : prev
        );
      }
    }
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

  const handleCancelSubscription = (): void => {
    if (onChangeRole) onChangeRole('free');
    setShowCancelConfirm(false);
    setCancelMessage('Subscription cancelled. Auto-renewal has been turned off.');
    setTimeout(() => setCancelMessage(null), 4000);
  };

  const handleExportDiagnostics = async (): Promise<void> => {
    setIsExportingDiagnostics(true);
    Logger.info('SettingsView', 'User triggered diagnostics ZIP export');
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const zipPath = await invoke<string>('export_diagnostics_zip');
      setDiagnosticsSuccessPath(zipPath);
      Logger.info('SettingsView', `Diagnostics exported successfully to ${zipPath}`);
    } catch (err: unknown) {
      Logger.error('SettingsView', `Diagnostics export failed: ${err}`);
    } finally {
      setIsExportingDiagnostics(false);
      setTimeout(() => setDiagnosticsSuccessPath(null), 8000);
    }
  };

  return (
    <div className="space-y-4 pb-8 pr-1">
      <SystemDetailsCard
        platform={DESKTOP_PLATFORM}
        isExportingDiagnostics={isExportingDiagnostics}
        onExportDiagnostics={handleExportDiagnostics}
      />

      <SubscriptionDetailsCard
        tier={tier}
        role={role}
        isProActive={isProActive}
        isAutoRenew={isAutoRenew}
        billingCycle={billingCycle}
        paymentMethod={paymentMethod}
        showCancelConfirm={showCancelConfirm}
        cancelMessage={cancelMessage}
        onUpgrade={onOpenSubscription}
        onEditSubscription={() => setIsEditSubscriptionOpen(true)}
        onToggleCancelConfirm={setShowCancelConfirm}
        onConfirmCancel={handleCancelSubscription}
      />

      <GeneralPreferencesCard
        subtitle="Configure system startup, background execution, and desktop notifications."
        items={[
          {
            id: 'startAtLogin',
            title: 'Launch Voltzity at Login',
            description: 'Start automatically in the macOS menu bar to keep memory optimized.',
            enabled: startAtLogin,
            onToggle: () => setStartAtLogin((prev) => !prev),
          },
          {
            id: 'notificationsEnabled',
            title: 'Memory Relief Notifications',
            description: 'Notify when memory is purged or heavy background apps are hibernated.',
            enabled: notificationsEnabled,
            onToggle: () => setNotificationsEnabled((prev) => !prev),
          },
        ]}
      />

      <LanguageRegionCard selectedLanguage={selectedLanguage} onSelectLanguage={setSelectedLanguage} />

      <ThemeAppearanceCard />

      <SafetyWhitelistCard
        systemApps={systemApps}
        pinnedApps={pinnedApps}
        whitelistMessage={whitelistMessage}
        onAddApp={handleAddWhitelistApp}
        onRemoveApp={handleRemoveWhitelistApp}
      />

      <DiagnosticsLogsCard
        logPath={DESKTOP_PLATFORM.logPath}
        isExporting={isExportingDiagnostics}
        successPath={diagnosticsSuccessPath}
        onExport={handleExportDiagnostics}
      />

      {isSandboxVisible && onChangeRole && (
        <RoleSandboxCard role={role} baseRole={baseRole} onChangeRole={onChangeRole} />
      )}

      <SoftwareUpdatesCard
        releaseChannelLabel={DESKTOP_PLATFORM.releaseChannelLabel}
        isCheckingUpdates={isCheckingUpdates}
        updateInfo={updateInfo}
        onCheckForUpdates={handleCheckForUpdates}
        onUpdateAndRestart={handleUpdateAndRestart}
      />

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
            `Subscription updated: Auto-renewal ${details.isAutoRenew ? 'Active' : 'Paused'}, ${
              details.billingCycle === 'monthly' ? '$0.99/mo' : '$9.99/yr'
            } via ${details.paymentMethod}.`
          );
          setTimeout(() => setCancelMessage(null), 5000);
        }}
      />
    </div>
  );
};
