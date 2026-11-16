import React, { useState } from 'react';
import {
  GlassCard,
  GlassButton,
  TierBadge,
  useTheme,
  RamGauge,
  EditSubscriptionModal,
  SubscriptionDetails,
  isRoleSandboxVisible,
} from '@voltzity/ui';
import {
  Crown,
  Sparkles,
  Shield,
  Sliders,
  Palette,
  FolderArchive,
  User,
  CheckCircle2,
  Sun,
  Moon,
  Laptop,
  Zap,
  Code,
} from 'lucide-react';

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
 * Mobile Preferences & Subscription Settings View.
 * Matches Voltzity Desktop settings architecture with synchronized
 * system details, Pro subscription management, appearance themes,
 * general preferences, diagnostics, account profiles, and role switch sandbox.
 *
 * @param props - Component configuration properties.
 * @returns Mobile Settings view component.
 */
export const MobileSettingsView: React.FC<MobileSettingsViewProps> = ({
  role = 'free',
  baseRole = 'free',
  isGuest = false,
  userEmail,
  userName,
  onChangeRole,
  onRequireAccount,
}) => {
  /** Active application theme context */
  const { theme, setTheme } = useTheme();
  /** Whether the user account holds Pro entitlement (strictly derived from role & guest status) */
  const isProActive: boolean = !isGuest && (role === 'pro' || role === 'developer' || role === 'admin');
  /** Feedback toast notification */
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  /** Developer sandbox visibility: strictly guarded for authenticated developers and admins */
  const isSandboxVisible: boolean = isRoleSandboxVisible({
    isGuest,
    baseRole,
    hasChangeCallback: Boolean(onChangeRole),
  });

  /** Subscription cancellation modal / confirmation state */
  const [showCancelConfirm, setShowCancelConfirm] = useState<boolean>(false);
  /** Edit Subscription modal visibility state */
  const [isEditSubscriptionOpen, setIsEditSubscriptionOpen] = useState<boolean>(false);
  /** Auto-renewal active status */
  const [isAutoRenew, setIsAutoRenew] = useState<boolean>(true);
  /** Selected billing cycle frequency */
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  /** Active payment method display label */
  const [paymentMethod, setPaymentMethod] = useState<string>('Google Play (•••• 4242)');

  /** General preference toggles */
  const [autoTrimOnLaunch, setAutoTrimOnLaunch] = useState<boolean>(true);
  const [lowMemoryNotifications, setLowMemoryNotifications] = useState<boolean>(true);
  const [backgroundSync, setBackgroundSync] = useState<boolean>(true);

  /**
   * Handles subscription cancellation.
   *
   * @returns void
   */
  const handleCancelSubscription = (): void => {
    setIsAutoRenew(false);
    if (onChangeRole) {
      onChangeRole('free');
    }
    setShowCancelConfirm(false);
    setToastNotice('Subscription cancelled. Auto-renewal has been turned off.');
    setTimeout(() => setToastNotice(null), 4000);
  };

  /**
   * Handles saving edited subscription preferences.
   *
   * @param details - Updated subscription parameters.
   * @returns void
   */
  const handleSaveSubscription = (details: SubscriptionDetails): void => {
    setIsAutoRenew(details.isAutoRenew);
    setBillingCycle(details.billingCycle);
    setPaymentMethod(details.paymentMethod);
    setIsEditSubscriptionOpen(false);
    setToastNotice(
      `Subscription updated: Auto-renewal ${details.isAutoRenew ? 'Active' : 'Paused'}, ${
        details.billingCycle === 'monthly' ? '$0.99/mo' : '$9.99/yr'
      }.`
    );
    setTimeout(() => setToastNotice(null), 4000);
  };

  /**
   * Simulates diagnostics log export on mobile.
   *
   * @returns void
   */
  const handleExportDiagnostics = (): void => {
    setToastNotice('Diagnostics report generated in /Documents/Voltzity_Diagnostics.zip');
    setTimeout(() => setToastNotice(null), 4000);
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Toast Notification */}
      {toastNotice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{toastNotice}</span>
        </div>
      )}

      {/* 0. System Details Overview Card (Pinned Top) */}
      <GlassCard className="p-4">
        <div className="flex items-center gap-3.5">
          <RamGauge
            pressurePercentage={100}
            status="Normal"
            totalBytes={8 * 1024 ** 3}
            usedBytes={8 * 1024 ** 3}
            size={76}
            customCenterValue="ARM64"
          />
          <div className="min-w-0 flex flex-col justify-center">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                System Details
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20 shrink-0">
                ANDROID • ARM64
              </span>
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Host: <strong className="text-emerald-600 dark:text-volt-400 font-mono text-xs">Google Pixel 8 (Linux 6.1)</strong>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
              Google Tensor G3 architecture with modern hardware memory compaction active.
            </p>
          </div>
        </div>
      </GlassCard>

      {/* 1. Consolidated Subscription & Plan Details */}
      <GlassCard className="p-4 space-y-3.5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-500 fill-current" />
              Subscription & Plan Details
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Manage your plan, check unlocked features, and review billing status.
            </p>
          </div>

          <TierBadge tier={isProActive ? 'Pro' : 'Free'} showDemoToggle={false} />
        </div>

        {/* Current Plan Overview Card */}
        <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl ${
                isProActive
                  ? 'bg-amber-500/15 text-amber-500'
                  : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              {isProActive ? <Sparkles className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{isProActive ? 'Voltzity Pro Member' : 'Voltzity Free Plan'}</span>
                <span className="text-[9px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-volt-400 font-bold">
                  {isProActive ? 'Pro Active' : 'Free'}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isProActive
                  ? 'All features unlocked: Auto-Pilot automation, project cleaners, and phone remote sync.'
                  : 'Basic memory and process controls unlocked. Pro adds background automation ($0.99/mo or $9.99/yr).'}
              </div>
            </div>
          </div>

          {isProActive ? (
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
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
              type="button"
              onClick={() => {
                if (isGuest) {
                  if (onRequireAccount) onRequireAccount();
                } else if (onChangeRole) {
                  onChangeRole('pro');
                }
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 text-xs font-bold transition-all shadow-md shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Get Pro ($0.99/mo)</span>
            </button>
          )}
        </div>

        {/* Pro Upcoming Subscription & Billing Metadata */}
        {isProActive && (
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
              <span className="text-slate-500 dark:text-slate-400 text-[10px]">Next Billing Date</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono text-xs">Dec 18, 2026</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
              <span className="text-slate-500 dark:text-slate-400 text-[10px]">Billing Cycle</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono text-xs">
                {billingCycle === 'monthly' ? '$0.99 / Monthly' : '$9.99 / Annual'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
              <span className="text-slate-500 dark:text-slate-400 text-[10px]">Payment Method</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono text-xs truncate" title={paymentMethod}>
                {paymentMethod}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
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
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/30 space-y-2.5 animate-fade-in">
            <div>
              <h4 className="text-xs font-bold text-rose-900 dark:text-rose-300">
                Cancel Voltzity Pro subscription?
              </h4>
              <p className="text-[11px] text-rose-700 dark:text-rose-400 mt-0.5">
                Auto-renewal will be turned off. You will retain Pro features until Dec 18, 2026.
              </p>
            </div>
            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
              >
                Keep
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
      </GlassCard>

      {/* 2. Appearance & Theme (Synchronized 3-Option Mode Switcher) */}
      <GlassCard className="p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Palette className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
              Appearance & Theme
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Personalize the liquid-glass look across dark, light, and system modes.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {/* Dark Obsidian */}
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
              theme === 'dark'
                ? 'bg-slate-900 text-white border-emerald-500 dark:border-volt-400 shadow-sm'
                : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-slate-300'
            }`}
          >
            <Moon className="w-5 h-5 text-volt-400" />
            <span className="text-xs font-bold">Dark Obsidian</span>
          </button>

          {/* Light Glass */}
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
              theme === 'light'
                ? 'bg-white text-slate-900 border-emerald-500 shadow-sm font-bold'
                : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-slate-300'
            }`}
          >
            <Sun className="w-5 h-5 text-amber-500" />
            <span className="text-xs font-bold">Light Glass</span>
          </button>

          {/* System Default */}
          <button
            type="button"
            onClick={() => setTheme('system')}
            className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
              theme === 'system'
                ? 'bg-slate-200 dark:bg-white/15 text-slate-900 dark:text-white border-emerald-500 dark:border-volt-400 shadow-sm'
                : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-slate-300'
            }`}
          >
            <Laptop className="w-5 h-5 text-sky-500" />
            <span className="text-xs font-bold">System Default</span>
          </button>
        </div>
      </GlassCard>

      {/* 3. General Preferences */}
      <GlassCard className="p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
              General Preferences
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Configure system startup, background execution, and mobile notifications.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Auto-Trim on Launch</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Purge stale cache pages when opening app</div>
            </div>
            <button
              type="button"
              onClick={() => setAutoTrimOnLaunch((prev) => !prev)}
              className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer ${
                autoTrimOnLaunch ? 'bg-emerald-600 dark:bg-volt-400' : 'bg-slate-300 dark:bg-white/20'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white dark:bg-obsidian-950 absolute top-1 transition-transform ${
                  autoTrimOnLaunch ? 'left-5' : 'left-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Low Memory Notifications</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Alert when mobile RAM pressure exceeds 85%</div>
            </div>
            <button
              type="button"
              onClick={() => setLowMemoryNotifications((prev) => !prev)}
              className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer ${
                lowMemoryNotifications ? 'bg-emerald-600 dark:bg-volt-400' : 'bg-slate-300 dark:bg-white/20'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white dark:bg-obsidian-950 absolute top-1 transition-transform ${
                  lowMemoryNotifications ? 'left-5' : 'left-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">LAN Background Discovery</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Advertise companion presence to paired PC/Mac</div>
            </div>
            <button
              type="button"
              onClick={() => setBackgroundSync((prev) => !prev)}
              className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer ${
                backgroundSync ? 'bg-emerald-600 dark:bg-volt-400' : 'bg-slate-300 dark:bg-white/20'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white dark:bg-obsidian-950 absolute top-1 transition-transform ${
                  backgroundSync ? 'left-5' : 'left-1'
                }`}
              />
            </button>
          </div>
        </div>
      </GlassCard>

      {/* 4. Diagnostics & Logging */}
      <GlassCard className="p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderArchive className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
              Diagnostics & Logging
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Export diagnostic logs and telemetry.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">Mobile Diagnostics Report</div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">Collect kernel memory & socket logs</div>
          </div>

          <GlassButton
            size="sm"
            variant="secondary"
            className="h-8 text-xs font-semibold cursor-pointer"
            onClick={handleExportDiagnostics}
          >
            Export ZIP
          </GlassButton>
        </div>
      </GlassCard>

      {/* 5. Account & Profile */}
      <GlassCard className="p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
              Account & Profile
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Cross-device Voltzity account and entitlement synchronization.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-volt-400 flex items-center justify-center font-bold text-xs border border-emerald-500/20">
              {isGuest ? 'G' : (userName || userEmail || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {isGuest ? 'Guest Session (Unlinked)' : (userEmail || 'user@voltzity.com')}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                {isGuest ? 'Sign in to sync Pro, Dev, or Admin entitlements' : 'Voltzity Cross-Device Account'}
              </div>
            </div>
          </div>

          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20">
            {isGuest ? 'FREE GUEST' : `${role} SYNCED`}
          </span>
        </div>

        {/* Role Switch Sandbox for Mobile Gating Testing (Developer / Admin only) */}
        {isSandboxVisible && onChangeRole && (
          <div className="p-3.5 rounded-xl border-2 border-purple-500/30 dark:border-purple-400/30 bg-purple-50/20 dark:bg-purple-950/10 space-y-2.5 mt-2">
            <div className="flex items-center justify-between pb-1.5 border-b border-purple-200/50 dark:border-purple-500/20">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">Role Switch Sandbox</h4>
              </div>
              <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-700 dark:text-purple-300 font-bold">
                Current: {role}
              </span>
            </div>

            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Switch account tier to test feature gating, Auto-Pilot locks, and upgrade flows.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {(baseRole === 'admin'
                ? (['free', 'pro', 'developer', 'admin'] as const)
                : (['free', 'pro', 'developer'] as const)
              ).map((r) => {
                const isSelected: boolean = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onChangeRole(r)}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-black shadow-md border-transparent'
                        : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-purple-400 font-semibold'
                    }`}
                  >
                    <div className="text-xs uppercase font-bold">{r}</div>
                    <div className="text-[9px] opacity-75 mt-0.5">
                      {r === 'free'
                        ? 'Standard'
                        : r === 'pro'
                        ? 'Pro Plan'
                        : r === 'developer'
                        ? 'Developer'
                        : 'Master Admin'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </GlassCard>

      {/* Edit Subscription Modal */}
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
