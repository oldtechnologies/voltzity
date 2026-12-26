import React from 'react';
import {
  Crown,
  Sparkles,
  Shield,
  Sliders,
  Globe,
  Check,
  Monitor,
  Sun,
  Moon,
  Zap,
  Download,
  CheckCircle,
} from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { GlassButton } from '../components/GlassButton';
import { RamGauge } from '../components/RamGauge';
import { TierBadge } from '../components/TierBadge';
import { useTheme } from '../theme/ThemeProvider';
import { SETTINGS_LANGUAGES } from './settingsConstants';
import type {
  GeneralPreferenceItem,
  SettingsPlatformInfo,
  SubscriptionSectionProps,
} from './settingsTypes';

/** Props for SystemDetailsCard. */
export interface SystemDetailsCardProps {
  /** Platform hardware and OS metadata. */
  platform: SettingsPlatformInfo;
  /** True while diagnostics archive export is running. */
  isExportingDiagnostics: boolean;
  /** Callback to trigger diagnostics export. */
  onExportDiagnostics: () => void;
}

/**
 * Top overview card showing platform RamGauge, host OS metadata,
 * diagnostics action button, and 4 hardware/security metric cells.
 */
export const SystemDetailsCard: React.FC<SystemDetailsCardProps> = ({
  platform,
  isExportingDiagnostics,
  onExportDiagnostics,
}) => (
  <GlassCard className="p-4 md:p-5 shrink-0">
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <RamGauge
            pressurePercentage={100}
            status="Normal"
            totalBytes={platform.totalRamBytes}
            usedBytes={platform.totalRamBytes}
            size={80}
            customCenterValue={platform.gaugeCenter}
          />
          <div className="min-w-0 flex flex-col justify-center">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                System Details
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20 shrink-0">
                {platform.badge}
              </span>
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Host: <strong className="text-emerald-600 dark:text-volt-400 font-mono text-xs sm:text-sm">{platform.hostLabel}</strong>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
              {platform.description}
            </p>
          </div>
        </div>

        <div className="flex items-center shrink-0 justify-end">
          <GlassButton
            variant="volt"
            size="sm"
            className="w-32 sm:w-40 h-9 justify-center text-center font-bold"
            icon={<Download className={`w-3.5 h-3.5 ${isExportingDiagnostics ? 'animate-bounce' : ''}`} />}
            onClick={onExportDiagnostics}
            disabled={isExportingDiagnostics}
          >
            {isExportingDiagnostics ? 'Exporting...' : 'Diagnostics'}
          </GlassButton>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs">
        {platform.metrics.map((metric) => (
          <div
            key={metric.label}
            className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0"
          >
            <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">
              {metric.label}
            </span>
            <span
              className={`font-bold text-xs font-mono block truncate ${
                metric.highlight
                  ? 'text-emerald-600 dark:text-volt-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {metric.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  </GlassCard>
);

/**
 * Consolidated Subscription & Plan Details card shared by Desktop and Mobile.
 */
export const SubscriptionDetailsCard: React.FC<SubscriptionSectionProps> = ({
  tier,
  role,
  isProActive,
  isAutoRenew,
  billingCycle,
  paymentMethod,
  showCancelConfirm,
  cancelMessage,
  onUpgrade,
  onEditSubscription,
  onToggleCancelConfirm,
  onConfirmCancel,
}) => (
  <GlassCard className="p-4 sm:p-6">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
      <div>
        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 fill-current" />
          Subscription & Plan Details
        </h3>
        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Manage your plan, check unlocked features, and review billing status.
        </p>
      </div>
      <div className="flex items-center gap-3 self-start sm:self-center">
        <TierBadge tier={tier} showDemoToggle={false} />
      </div>
    </div>

    <div className="mt-4 p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
      <div className="flex items-center gap-3">
        <div
          className={`p-2.5 rounded-xl ${
            isProActive
              ? 'bg-amber-500/15 text-amber-500'
              : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
          }`}
        >
          {isProActive ? <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" /> : <Shield className="w-5 h-5 sm:w-6 sm:h-6" />}
        </div>
        <div>
          <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>{isProActive ? 'Voltzity Pro Member' : 'Voltzity Free Plan'}</span>
            <span className="text-[9px] sm:text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-volt-400 font-bold">
              {role}
            </span>
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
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
            onClick={onEditSubscription}
            className="w-20 h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center justify-center text-center whitespace-nowrap"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onToggleCancelConfirm(true)}
            className="w-20 h-8 rounded-xl border border-rose-300 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center text-center whitespace-nowrap"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onUpgrade}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 text-xs font-bold transition-all shadow-md shrink-0 cursor-pointer flex items-center gap-1.5"
        >
          <Zap className="w-3.5 h-3.5 fill-current" />
          <span>Get Pro ($0.99/mo)</span>
        </button>
      )}
    </div>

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

    {showCancelConfirm && (
      <div className="mt-4 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
            onClick={() => onToggleCancelConfirm(false)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
          >
            Keep Subscription
          </button>
          <button
            type="button"
            onClick={onConfirmCancel}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            Confirm Cancellation
          </button>
        </div>
      </div>
    )}

    {cancelMessage && (
      <div className="mt-3 p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center gap-2">
        <CheckCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        <span>{cancelMessage}</span>
      </div>
    )}
  </GlassCard>
);

/** Props for GeneralPreferencesCard. */
export interface GeneralPreferencesCardProps {
  /** Subtitle describing platform preferences. */
  subtitle: string;
  /** Toggle items to render. */
  items: GeneralPreferenceItem[];
}

/**
 * General Preferences toggle card shared by Desktop and Mobile.
 */
export const GeneralPreferencesCard: React.FC<GeneralPreferencesCardProps> = ({ subtitle, items }) => (
  <GlassCard className="p-4 sm:p-6">
    <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-200 dark:border-white/10">
      <Sliders className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-volt-400" />
      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">General Preferences</h3>
        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
      </div>
    </div>

    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 gap-3"
        >
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.description}</div>
          </div>
          <button
            type="button"
            onClick={item.onToggle}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
              item.enabled ? 'bg-emerald-600 dark:bg-volt-400' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200 ${
                item.enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      ))}
    </div>
  </GlassCard>
);

/** Props for LanguageRegionCard. */
export interface LanguageRegionCardProps {
  /** Active language code. */
  selectedLanguage: string;
  /** Callback when user picks a language. */
  onSelectLanguage: (code: string) => void;
}

/**
 * Language & Region selector card shared by Desktop and Mobile.
 */
export const LanguageRegionCard: React.FC<LanguageRegionCardProps> = ({
  selectedLanguage,
  onSelectLanguage,
}) => (
  <GlassCard className="p-4 sm:p-6">
    <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-200 dark:border-white/10">
      <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-volt-400" />
      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Language & Region</h3>
        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
          Select your preferred language. Voltzity matches your system language by default.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
      {SETTINGS_LANGUAGES.map((lang) => (
        <button
          key={lang.code}
          type="button"
          onClick={() => onSelectLanguage(lang.code)}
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
);

/**
 * Theme & Appearance 3-way switcher (System / Light / Dark) backed by ThemeProvider.
 */
export const ThemeAppearanceCard: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const options = [
    { mode: 'system' as const, label: 'System', icon: <Monitor className="w-4 h-4 text-sky-500" /> },
    { mode: 'light' as const, label: 'Light', icon: <Sun className="w-4 h-4 text-emerald-600" /> },
    { mode: 'dark' as const, label: 'Dark', icon: <Moon className="w-4 h-4 text-emerald-600 dark:text-volt-400" /> },
  ];

  return (
    <GlassCard className="p-4 sm:p-6">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Theme & Appearance</h3>
      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mb-4">
        Choose between crisp Light mode, signature Dark mode, or automatic System switching.
      </p>

      <div className="grid grid-cols-3 gap-3">
        {options.map((item) => (
          <button
            key={item.mode}
            type="button"
            onClick={() => setTheme(item.mode)}
            className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
              theme === item.mode
                ? 'bg-slate-900 text-white shadow-md dark:bg-volt-400/15 dark:border-volt-400 dark:text-white dark:shadow-volt'
                : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </GlassCard>
  );
};
