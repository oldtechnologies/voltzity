/**
 * Shared types for Voltzity Settings across Desktop and Mobile surfaces.
 */

import type { LicenseTier } from '../components/TierBadge';

/** Platform-specific hardware/OS metric shown in SystemDetailsCard. */
export interface SystemMetricCell {
  /** Metric label (e.g., "Architecture"). */
  label: string;
  /** Formatted metric value (e.g., "ARM64 Apple Silicon"). */
  value: string;
  /** Whether to highlight the value in accent green/volt. */
  highlight?: boolean;
}

/** Platform metadata for System Details & Diagnostics cards. */
export interface SettingsPlatformInfo {
  /** Hardware/OS pill badge (e.g., "APPLE SILICON • ARM64"). */
  badge: string;
  /** Host OS string (e.g., "macOS Sequoia (Darwin 24.x)"). */
  hostLabel: string;
  /** Short hardware/security summary. */
  description: string;
  /** Center text rendered inside RamGauge. */
  gaugeCenter: string;
  /** Total system RAM in bytes for RamGauge sizing. */
  totalRamBytes: number;
  /** 4-column summary metric cells. */
  metrics: SystemMetricCell[];
  /** Active rolling log file path. */
  logPath: string;
  /** Default billing payment label. */
  defaultPaymentMethod: string;
  /** Release channel label for updates card. */
  releaseChannelLabel: string;
}

/** Single boolean preference toggle item. */
export interface GeneralPreferenceItem {
  /** Stable preference identifier. */
  id: string;
  /** Preference title. */
  title: string;
  /** Preference description. */
  description: string;
  /** Current boolean state. */
  enabled: boolean;
  /** Toggle handler. */
  onToggle: () => void;
}

/** Software update check result payload. */
export interface UpdateCheckResult {
  /** Installed app version string. */
  current_version: string;
  /** Latest available release version string. */
  latest_version: string;
  /** True when a newer release is available. */
  update_available: boolean;
  /** Optional installer or release URL. */
  download_url: string | null;
  /** Human-readable status summary. */
  message: string;
}

/** Entitlement role identifier. */
export type SettingsRole = 'free' | 'pro' | 'developer' | 'admin';

/** Props shared by SubscriptionDetailsCard. */
export interface SubscriptionSectionProps {
  /** Active license tier. */
  tier: LicenseTier;
  /** Active role. */
  role: SettingsRole;
  /** Whether Pro entitlement is active. */
  isProActive: boolean;
  /** Auto-renewal status. */
  isAutoRenew: boolean;
  /** Billing cycle frequency. */
  billingCycle: 'monthly' | 'annual';
  /** Payment method display string. */
  paymentMethod: string;
  /** Whether cancellation confirmation box is visible. */
  showCancelConfirm: boolean;
  /** Optional cancellation feedback message. */
  cancelMessage?: string | null;
  /** Triggered when a non-Pro user clicks Get Pro. */
  onUpgrade?: () => void;
  /** Triggered when clicking Edit on active Pro plan. */
  onEditSubscription: () => void;
  /** Toggles cancellation confirmation box. */
  onToggleCancelConfirm: (show: boolean) => void;
  /** Confirms subscription cancellation. */
  onConfirmCancel: () => void;
}
