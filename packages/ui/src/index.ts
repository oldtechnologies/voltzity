/**
 * @voltzity/ui
 *
 * Liquid Glass Design System and Shared UI Components for Voltzity Desktop,
 * Mobile, and Web applications.
 */

// Styles
import './styles/liquid-glass.css';

// Theme Subsystem
export * from './theme/ThemeProvider';

// Components
export * from './components/GlassCard';
export * from './components/GlassButton';
export * from './components/GlassModal';
export * from './components/RamGauge';
export * from './components/SunburstChart';
export * from './components/CommandPalette';
export * from './components/TierBadge';
export * from './components/StatusIndicator';
export * from './components/VoltLogo';
export * from './components/SubscriptionModal';
export * from './components/EditSubscriptionModal';
export * from './components/ToastBanner';
export * from './components/ErrorBoundary';

// Settings Subsystem
export * from './settings/settingsTypes';
export * from './settings/settingsConstants';
export * from './settings/SettingsOverviewCards';
export * from './settings/SettingsPolicyCards';

// Auto-Pilot Subsystem
export * from './autopilot/autoPilotCatalog';

// Hooks
export * from './hooks/useNotification';
export * from './hooks/useAuthSession';
export * from './firebase';

// Utilities & Diagnostics
export * from './utils/logger';
export * from './utils/formatters';
export * from './utils/runtimeEnv';

// Authentication & Identity
export * from './auth/reservedAccounts';
export * from './auth/rolePolicy';
export * from './auth/emailValidation';
