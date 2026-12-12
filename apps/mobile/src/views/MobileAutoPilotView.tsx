import React, { useState } from 'react';
import { GlassCard } from '@voltzity/ui';
import { Bot, Sparkles, CheckCircle2, Shield, Zap, RefreshCw, Lock, Crown } from 'lucide-react';

/**
 * Representation of an automated optimization rule.
 */
export interface MobileAutoPilotRule {
  /** Numeric identifier for the rule. */
  id: number;
  /** Friendly title describing rule target. */
  name: string;
  /** Trigger condition for execution. */
  trigger: string;
  /** Action executed when condition meets criteria. */
  action: string;
  /** Whether the rule is actively monitored. */
  enabled: boolean;
}

/**
 * Component properties for MobileAutoPilotView.
 */
export interface MobileAutoPilotViewProps {
  /** User's access tier/role */
  role?: 'free' | 'pro' | 'developer' | 'admin';
  /** Callback to trigger Pro upgrade or sign-in requirement */
  onUpgrade?: () => void;
}

/**
 * Mobile Auto-Pilot Automation View.
 * Provides autonomous optimization rules, background memory relief,
 * and intelligent maintenance profiles synchronized with desktop.
 * Free/Guest users see the Pro lock state with upsell to sign in / upgrade.
 *
 * @param props - Entitlement role and upgrade handlers.
 * @returns Mobile Auto-Pilot view component.
 */
export const MobileAutoPilotView: React.FC<MobileAutoPilotViewProps> = ({
  role = 'free',
  onUpgrade,
}) => {
  /** Whether Auto-Pilot features are gated behind Pro entitlement */
  const isLocked: boolean = role === 'free';
  /** Master toggle for autonomous background engine */
  const [isAutoPilotActive, setIsAutoPilotActive] = useState<boolean>(!isLocked);
  /** Selected optimization profile */
  const [activeProfile, setActiveProfile] = useState<'balanced' | 'saver' | 'performance'>('balanced');
  /** Feedback toast notification */
  const [feedback, setFeedback] = useState<string | null>(null);

  /** Configurable automation rules */
  const [rules, setRules] = useState<MobileAutoPilotRule[]>([
    {
      id: 1,
      name: 'Emergency Memory Relief',
      trigger: 'When system memory crosses 85%',
      action: 'Pause background non-essential apps and compact caches',
      enabled: true,
    },
    {
      id: 2,
      name: 'Idle Browser Tab Auto-Discard',
      trigger: 'When tabs are inactive for > 15 minutes',
      action: 'Safely unload dormant web tabs without losing session state',
      enabled: true,
    },
    {
      id: 3,
      name: 'Battery Longevity Guard',
      trigger: 'When battery drops below 20%',
      action: 'Reduce background synchronization and telemetry polling frequency',
      enabled: true,
    },
    {
      id: 4,
      name: 'Thermal Throttling Guard',
      trigger: 'When CPU temperature rises under heavy load',
      action: 'Throttle high-energy background renderer tasks',
      enabled: true,
    },
    {
      id: 5,
      name: 'Nightly Cache Sweep',
      trigger: 'Daily at 03:00 AM while charging',
      action: 'Prune temporary media thumbnails and orphan logs',
      enabled: false,
    },
  ]);

  /**
   * Intercepts any interaction inside Auto-Pilot when locked behind Pro.
   *
   * @param e - Mouse click event.
   * @returns void
   */
  const handleLockedInteraction = (e: React.MouseEvent): void => {
    if (!isLocked) return;
    e.preventDefault();
    e.stopPropagation();
    if (onUpgrade) onUpgrade();
  };

  /**
   * Toggles individual rule enabled state with Pro lock guard.
   *
   * @param id - Rule identifier to toggle.
   * @returns void
   */
  const handleToggleRule = (id: number): void => {
    if (isLocked) {
      if (onUpgrade) onUpgrade();
      return;
    }
    setRules((prev: MobileAutoPilotRule[]) =>
      prev.map((r: MobileAutoPilotRule) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
    setFeedback('Rule updated successfully');
    setTimeout(() => setFeedback(null), 2500);
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Toast Notification */}
      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Pro Lock Upsell Banner */}
      {isLocked && (
        <div className="p-4 rounded-xl bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-transparent border border-amber-500/30 flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>Auto-Pilot is PRO Only</span>
                <Crown className="w-3.5 h-3.5 text-amber-500 fill-current" />
              </h4>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                Autonomous background optimization requires a Voltzity account with Pro entitlement ($0.99/mo).
              </p>
            </div>
          </div>
          {onUpgrade && (
            <button
              type="button"
              onClick={onUpgrade}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 text-xs font-bold transition-all shadow-md shrink-0 cursor-pointer"
            >
              Unlock PRO
            </button>
          )}
        </div>
      )}

      <div
        onClickCapture={handleLockedInteraction}
        className={`space-y-4 ${isLocked ? 'cursor-pointer select-none' : ''}`}
      >
      {/* Master Auto-Pilot Engine Banner */}
      <GlassCard className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-volt-400 shrink-0">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-white">Smart Auto-Pilot</span>
                <span
                  className={`text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 rounded-full ${
                    isAutoPilotActive
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                      : 'bg-slate-200 dark:bg-white/10 text-slate-500 border border-slate-300 dark:border-white/10'
                  }`}
                >
                  {isAutoPilotActive ? 'ACTIVE' : 'STANDBY'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Automated memory compaction and power optimization running in background.
              </p>
            </div>
          </div>

          {/* Toggle Switch */}
          <button
            type="button"
            onClick={() => {
              if (isLocked) {
                if (onUpgrade) onUpgrade();
                return;
              }
              setIsAutoPilotActive((prev: boolean) => !prev);
            }}
            className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
              isAutoPilotActive && !isLocked ? 'bg-emerald-600 dark:bg-volt-400' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <div
              className={`bg-white dark:bg-obsidian-950 w-4 h-4 rounded-full shadow-md transform transition-transform ${
                isAutoPilotActive && !isLocked ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Profile Switcher */}
        <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Profile:</span>
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
            {(
              [
                { id: 'saver', label: 'Battery', icon: <Zap className="w-3 h-3" /> },
                { id: 'balanced', label: 'Balanced', icon: <Shield className="w-3 h-3" /> },
                { id: 'performance', label: 'Boost', icon: <Sparkles className="w-3 h-3" /> },
              ] as const
            ).map((profile) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => setActiveProfile(profile.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                  activeProfile === profile.id
                    ? 'bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {profile.icon}
                <span>{profile.label}</span>
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      {/* Rule List Header */}
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Automation Rules ({rules.filter((r) => r.enabled).length}/{rules.length} Active)
        </span>
        <button
          type="button"
          onClick={() => {
            setFeedback('Synchronized rules with desktop');
            setTimeout(() => setFeedback(null), 2000);
          }}
          className="text-[11px] text-emerald-600 dark:text-volt-400 font-semibold flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Sync</span>
        </button>
      </div>

      {/* Rules List */}
      <div className="space-y-2.5">
        {rules.map((rule: MobileAutoPilotRule) => (
          <GlassCard key={rule.id} className="p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  {rule.name}
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-volt-400 font-medium block mt-0.5">
                  ⚡ {rule.trigger}
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {rule.action}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleToggleRule(rule.id)}
                className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer shrink-0 mt-0.5 ${
                  rule.enabled && isAutoPilotActive
                    ? 'bg-emerald-600 dark:bg-volt-400'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <div
                  className={`bg-white dark:bg-obsidian-950 w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    rule.enabled && isAutoPilotActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </GlassCard>
        ))}
      </div>
      </div>
    </div>
  );
};
