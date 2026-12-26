import React, { useState, useEffect } from 'react';
import {
  EditSubscriptionModal,
  SubscriptionDetails,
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
import { CheckCircle2 } from 'lucide-react';

/** Storage key for user-pinned protected apps on mobile. */
const WHITELIST_STORAGE_KEY = 'voltzity_mobile_pinned_apps';

/** Platform metadata for Android mobile host. */
const MOBILE_PLATFORM: SettingsPlatformInfo = {
  badge: 'ANDROID • ARM64',
  hostLabel: 'Android Device (Linux 6.1)',
  description: 'ARM64 architecture with hardware memory compaction and SELinux protection active.',
  gaugeCenter: 'ARM64',
  totalRamBytes: 8 * 1024 ** 3,
  metrics: [
    { label: 'Architecture', value: 'ARM64 (aarch64)' },
    { label: 'Kernel Release', value: 'Linux 6.1 LTS' },
    { label: 'System Memory', value: 'LPDDR5 Unified' },
    { label: 'Security Status', value: 'SELinux Enforcing', highlight: true },
  ],
  logPath: '/Documents/Voltzity/voltzity.log',
  defaultPaymentMethod: 'Google Play (•••• 4242)',
  releaseChannelLabel: 'Voltzity Mobile release.',
};

/** Default protected Android/system processes that cannot be paused. */
const DEFAULT_SYSTEM_APPS = [
  'system_server',
  'surfaceflinger',
  'zygote64',
  'com.android.systemui',
  'vold',
  'netd',
];

/**
 * Component properties for MobileSettingsView.
 */
export interface MobileSettingsViewProps {
  /** Active entitlement role tier */
  role?: 'free' | 'pro' | 'developer' | 'admin';
  /** Base permanent user role */
  baseRole?: 'free' | 'pro' | 'developer' | 'admin';
  /** Whether the current session is an unauthenticated guest user */
  isGuest?: boolean;
  /** Authenticated user account email address */
  userEmail?: string;
  /** Authenticated user display name */
  userName?: string;
  /** Role modification callback (strictly active for developer/admin accounts) */
  onChangeRole?: (newRole: 'free' | 'pro' | 'developer' | 'admin') => void;
  /** Callback to prompt authentication or sign-in for account-required tiers (Pro, Dev, Admin) */
  onRequireAccount?: () => void;
}

/**
 * Mobile Settings view powered by shared @voltzity/ui cards
 * and mobile localStorage/companion adapters.
 *
 * @param props - Component configuration properties.
 * @returns Mobile Settings view component.
 */
export const MobileSettingsView: React.FC<MobileSettingsViewProps> = ({
  role = 'free',
  baseRole = 'free',
  isGuest = false,
  onChangeRole,
  onRequireAccount,
}) => {
  const isProActive: boolean = !isGuest && (role === 'pro' || role === 'developer' || role === 'admin');
  const tier = isProActive ? 'Pro' : 'Free';
  const isSandboxVisible: boolean = isRoleSandboxVisible({
    isGuest,
    baseRole,
    hasChangeCallback: Boolean(onChangeRole),
  });

  const [toastNotice, setToastNotice] = useState<string | null>(null);
  const [isExportingDiagnostics, setIsExportingDiagnostics] = useState<boolean>(false);
  const [diagnosticsSuccessPath, setDiagnosticsSuccessPath] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState<boolean>(false);
  const [isEditSubscriptionOpen, setIsEditSubscriptionOpen] = useState<boolean>(false);
  const [isAutoRenew, setIsAutoRenew] = useState<boolean>(true);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [paymentMethod, setPaymentMethod] = useState<string>(MOBILE_PLATFORM.defaultPaymentMethod);

  const [autoTrimOnLaunch, setAutoTrimOnLaunch] = useState<boolean>(true);
  const [lowMemoryNotifications, setLowMemoryNotifications] = useState<boolean>(true);
  const [backgroundSync, setBackgroundSync] = useState<boolean>(true);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('system');

  const [pinnedApps, setPinnedApps] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(WHITELIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [whitelistMessage, setWhitelistMessage] = useState<string | null>(null);
  const [isCheckingUpdates, setIsCheckingUpdates] = useState<boolean>(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(WHITELIST_STORAGE_KEY, JSON.stringify(pinnedApps));
    } catch {
      // Ignore storage failures
    }
  }, [pinnedApps]);

  const handleAddWhitelistApp = (appName: string): void => {
    if (!pinnedApps.includes(appName) && !DEFAULT_SYSTEM_APPS.includes(appName)) {
      setPinnedApps((prev) => [...prev, appName]);
    }
    setWhitelistMessage(`Added "${appName}" to safety whitelist.`);
    setTimeout(() => setWhitelistMessage(null), 3000);
  };

  const handleRemoveWhitelistApp = (appName: string): void => {
    setPinnedApps((prev) => prev.filter((item) => item !== appName));
  };

  const handleCancelSubscription = (): void => {
    setIsAutoRenew(false);
    if (onChangeRole) onChangeRole('free');
    setShowCancelConfirm(false);
    setToastNotice('Subscription cancelled. Auto-renewal has been turned off.');
    setTimeout(() => setToastNotice(null), 4000);
  };

  const handleSaveSubscription = (details: SubscriptionDetails): void => {
    setIsAutoRenew(details.isAutoRenew);
    setBillingCycle(details.billingCycle);
    setPaymentMethod(details.paymentMethod);
    setIsEditSubscriptionOpen(false);
    setToastNotice(
      `Subscription updated: Auto-renewal ${details.isAutoRenew ? 'Active' : 'Paused'}, ${
        details.billingCycle === 'monthly' ? '$0.99/mo' : '$9.99/yr'
      } via ${details.paymentMethod}.`
    );
    setTimeout(() => setToastNotice(null), 5000);
  };

  const handleExportDiagnostics = (): void => {
    setIsExportingDiagnostics(true);
    setTimeout(() => {
      const path = '/Documents/Voltzity_Diagnostics.zip';
      setDiagnosticsSuccessPath(path);
      setIsExportingDiagnostics(false);
      setToastNotice(`Diagnostics bundle saved: ${path}`);
      setTimeout(() => setDiagnosticsSuccessPath(null), 8000);
      setTimeout(() => setToastNotice(null), 4000);
    }, 250);
  };

  const handleCheckForUpdates = (): void => {
    setIsCheckingUpdates(true);
    setTimeout(() => {
      setIsCheckingUpdates(false);
      setUpdateInfo({
        current_version: '0.0.1',
        latest_version: '0.0.1',
        update_available: false,
        download_url: null,
        message: 'You are running the latest Voltzity Mobile release (v0.0.1).',
      });
    }, 300);
  };

  return (
    <div className="space-y-4 pb-20">
      {toastNotice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{toastNotice}</span>
        </div>
      )}

      <SystemDetailsCard
        platform={MOBILE_PLATFORM}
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
        onUpgrade={() => {
          if (isGuest) {
            if (onRequireAccount) onRequireAccount();
          } else if (onChangeRole) {
            onChangeRole('pro');
          }
        }}
        onEditSubscription={() => setIsEditSubscriptionOpen(true)}
        onToggleCancelConfirm={setShowCancelConfirm}
        onConfirmCancel={handleCancelSubscription}
      />

      <GeneralPreferencesCard
        subtitle="Configure system startup, background execution, and mobile notifications."
        items={[
          {
            id: 'autoTrimOnLaunch',
            title: 'Auto-Trim on Launch',
            description: 'Purge stale cache pages when opening Voltzity.',
            enabled: autoTrimOnLaunch,
            onToggle: () => setAutoTrimOnLaunch((prev) => !prev),
          },
          {
            id: 'lowMemoryNotifications',
            title: 'Memory Relief Notifications',
            description: 'Notify when memory is purged or heavy background apps are hibernated.',
            enabled: lowMemoryNotifications,
            onToggle: () => setLowMemoryNotifications((prev) => !prev),
          },
          {
            id: 'backgroundSync',
            title: 'LAN Background Discovery',
            description: 'Advertise companion presence to paired PC/Mac.',
            enabled: backgroundSync,
            onToggle: () => setBackgroundSync((prev) => !prev),
          },
        ]}
      />

      <LanguageRegionCard selectedLanguage={selectedLanguage} onSelectLanguage={setSelectedLanguage} />

      <ThemeAppearanceCard />

      <SafetyWhitelistCard
        systemApps={DEFAULT_SYSTEM_APPS}
        pinnedApps={pinnedApps}
        whitelistMessage={whitelistMessage}
        onAddApp={handleAddWhitelistApp}
        onRemoveApp={handleRemoveWhitelistApp}
      />

      <DiagnosticsLogsCard
        logPath={MOBILE_PLATFORM.logPath}
        isExporting={isExportingDiagnostics}
        successPath={diagnosticsSuccessPath}
        onExport={handleExportDiagnostics}
      />

      {isSandboxVisible && onChangeRole && (
        <RoleSandboxCard role={role} baseRole={baseRole} onChangeRole={onChangeRole} />
      )}

      <SoftwareUpdatesCard
        releaseChannelLabel={MOBILE_PLATFORM.releaseChannelLabel}
        isCheckingUpdates={isCheckingUpdates}
        updateInfo={updateInfo}
        onCheckForUpdates={handleCheckForUpdates}
      />

      <EditSubscriptionModal
        isOpen={isEditSubscriptionOpen}
        isAutoRenew={isAutoRenew}
        billingCycle={billingCycle}
        paymentMethod={paymentMethod}
        onClose={() => setIsEditSubscriptionOpen(false)}
        onSave={handleSaveSubscription}
      />
    </div>
  );
};
