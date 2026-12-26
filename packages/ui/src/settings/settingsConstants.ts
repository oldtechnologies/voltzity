/**
 * Shared constants for Voltzity Settings views.
 */

/** Supported UI languages across Desktop and Mobile. */
export const SETTINGS_LANGUAGES = [
  { code: 'system', label: 'System Default (Auto-Detect)' },
  { code: 'en', label: 'English (US)' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ja', label: '日本語' },
  { code: 'zh', label: '中文 (简体)' },
] as const;

/** Role display metadata for the Role Switch Sandbox. */
export const ROLE_SANDBOX_DESCRIPTIONS: Record<'free' | 'pro' | 'developer' | 'admin', string> = {
  free: 'Standard User',
  pro: '$0.99/mo Pro Plan',
  developer: 'Developer Access',
  admin: 'Master Admin',
};
