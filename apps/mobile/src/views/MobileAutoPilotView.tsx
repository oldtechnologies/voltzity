import React, { useState } from 'react';
import {
  GlassCard,
  GlassButton,
  RamGauge,
  APP_SLEEP_POLICY_LABELS,
  cycleSleepPolicy,
  createDefaultAutoPilotRules,
  type AutoPilotRule as MobileAutoPilotRule,
  type AppSleepPolicy,
} from '@voltzity/ui';
import { Bot, Plus, Lock, Crown, X, Clock, Sparkles, CheckCircle2 } from 'lucide-react';

export type { MobileAutoPilotRule };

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
 * Mirrors Desktop AutoPilotView's exact 2-tier overview card (RamGauge + New Rule + 4-column metrics),
 * domain-grouped automation rules, and Recent Automated / Manual Actions sections.
 * Free/Guest users see the Pro lock state with upsell to sign in / upgrade.
 */
export const MobileAutoPilotView: React.FC<MobileAutoPilotViewProps> = ({
  role = 'free',
  onUpgrade,
}) => {
  const isLocked: boolean = role === 'free';
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isNewRuleModalOpen, setIsNewRuleModalOpen] = useState<boolean>(false);
  const [newRuleName, setNewRuleName] = useState<string>('');
  const [newRuleTrigger, setNewRuleTrigger] = useState<string>('When system memory crosses 80%');
  const [newRuleAction, setNewRuleAction] = useState<string>('HibernateBackgroundApps');
  const [appSleepPolicy, setAppSleepPolicy] = useState<AppSleepPolicy>(() => {
    try {
      const saved = localStorage.getItem('voltzity_app_sleep_policy');
      return saved === 'aggressive' || saved === 'never' ? saved : 'smart';
    } catch {
      return 'smart';
    }
  });

  /** Cycles the global app sleep policy across all background apps. */
  const handleCycleSleepPolicy = () => {
    if (isLocked) {
      onUpgrade?.();
      return;
    }
    const next = cycleSleepPolicy(appSleepPolicy);
    setAppSleepPolicy(next);
    try {
      localStorage.setItem('voltzity_app_sleep_policy', next);
    } catch {
      // Ignore storage errors
    }
  };

  const sleepPolicyLabel = APP_SLEEP_POLICY_LABELS;

  const [rules, setRules] = useState<MobileAutoPilotRule[]>(() => createDefaultAutoPilotRules(isLocked));

  const handleLockedInteraction = (e: React.MouseEvent): void => {
    if (!isLocked) return;
    e.preventDefault();
    e.stopPropagation();
    if (onUpgrade) onUpgrade();
  };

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

  const handleSaveNewRule = (): void => {
    if (!newRuleName.trim()) return;
    const actionDisplayMap: Record<string, string> = {
      HibernateBackgroundApps: 'Pause non-essential background processes and compress memory',
      UnloadBrowserTabs: 'Safely discard idle browser tabs to reclaim working-set RAM',
      PurgeRamCaches: 'Purge inactive memory working-set caches and file buffers',
      NotifyOnly: 'Send high-memory notification without mutating processes',
    };
    const created: MobileAutoPilotRule = {
      id: Date.now(),
      category: newRuleAction === 'UnloadBrowserTabs' ? 'Apps' : 'Memory',
      name: newRuleName.trim(),
      trigger: newRuleTrigger,
      action: actionDisplayMap[newRuleAction] || 'Apply automated performance policy',
      enabled: true,
    };
    setRules((prev) => [created, ...prev]);
    setIsNewRuleModalOpen(false);
    setNewRuleName('');
    setFeedback(`Rule "${created.name}" added`);
    setTimeout(() => setFeedback(null), 2500);
  };

  const activeCount = rules.filter((r) => r.enabled && !isLocked).length;

  return (
    <div className="space-y-4 pb-24">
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
        className={`flex-1 min-h-0 flex flex-col gap-3 overflow-hidden ${isLocked ? 'cursor-pointer select-none' : ''}`}
      >
        {/* 0. Smart Auto-Pilot Overview Card (Matches Desktop 2-Tier Layout) */}
        <GlassCard className="p-4 shrink-0">
          <div className="flex flex-col gap-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <RamGauge
                  pressurePercentage={isLocked ? 0 : 100}
                  status="Normal"
                  totalBytes={100}
                  usedBytes={isLocked ? 0 : 100}
                  size={78}
                  customCenterValue={isLocked ? 'OFF' : 'ON'}
                />
                <div className="min-w-0 flex flex-col justify-center">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      Smart Auto-Pilot
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20 shrink-0">
                      AUTONOMOUS ENGINE
                    </span>
                  </div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Active: <strong className="text-emerald-600 dark:text-volt-400 font-mono text-sm">{activeCount} Rules</strong> ({rules.length} configured)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                    Autonomous background daemon policies protecting memory, battery, and CPU.
                  </p>
                </div>
              </div>

              <div className="flex items-center shrink-0 justify-end">
                <GlassButton
                  variant="volt"
                  size="sm"
                  className="w-full sm:w-40 h-9 justify-center text-center font-bold"
                  icon={<Plus className="w-3.5 h-3.5" />}
                  onClick={isLocked ? onUpgrade : () => setIsNewRuleModalOpen(true)}
                >
                  New
                </GlassButton>
              </div>
            </div>

            {/* Tier 2: 4-Column Metric Grid matching Desktop */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs">
              <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
                <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Configured Rules</span>
                <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                  {rules.length} Total
                </span>
              </div>
              <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
                <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Active Monitors</span>
                <span className="font-bold text-emerald-600 dark:text-volt-400 text-xs font-mono block">
                  {activeCount} Armed
                </span>
              </div>
              <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
                <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Engine State</span>
                <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                  {isLocked ? 'PRO Locked' : 'Running'}
                </span>
              </div>
              <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
                <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Audit Events</span>
                <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                  0 Recorded
                </span>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* 1. Rules Card Grouped by Domain (Matches Desktop) */}
        <GlassCard className="p-4 flex-1 min-h-0 flex flex-col overflow-hidden gap-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-white/10 shrink-0">
            <Bot className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">Automation Rules</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Set smart background rules to keep your device running smoothly around the clock.
              </p>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-5 pr-1">

          {(['Battery', 'Memory', 'Apps', 'Storage'] as const).map((cat) => {
            const catRules = rules.filter((r) => r.category === cat);
            if (catRules.length === 0) return null;
            return (
              <div key={cat} className="space-y-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
                  {cat} Automation
                </div>
                {catRules.map((rule: MobileAutoPilotRule) => (
                  <div
                    key={rule.id}
                    className={`flex items-center justify-between p-3.5 rounded-xl border transition-all gap-3 ${
                      rule.enabled && !isLocked
                        ? 'bg-white dark:bg-white/[0.04] border-slate-200 dark:border-white/10 shadow-sm'
                        : 'bg-slate-50/60 dark:bg-white/[0.01] border-slate-200/60 dark:border-white/5 opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span className="truncate">{rule.name}</span>
                        {isLocked && <Lock className="w-3 h-3 text-slate-400 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {rule.trigger}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleRule(rule.id);
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                        rule.enabled && !isLocked
                          ? 'bg-emerald-600 dark:bg-volt-400'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200 ${
                          rule.enabled && !isLocked ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                ))}
                {cat === 'Apps' && (
                  <div
                    onClick={isLocked ? onUpgrade : undefined}
                    className={`flex items-center justify-between p-3.5 rounded-xl border transition-all gap-3 ${
                      isLocked
                        ? 'cursor-pointer bg-slate-50/60 dark:bg-white/[0.01] border-slate-200/60 dark:border-white/5 opacity-75'
                        : 'bg-white dark:bg-white/[0.04] border-slate-200 dark:border-white/10 shadow-sm'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span className="truncate">Global App Sleep Policy</span>
                        {isLocked && <Lock className="w-3 h-3 text-slate-400 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Single background sleep mode across all non-system apps
                      </p>
                    </div>
                    <GlassButton
                      size="sm"
                      variant={isLocked ? 'secondary' : 'volt'}
                      className="w-28 justify-center shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCycleSleepPolicy();
                      }}
                    >
                      {sleepPolicyLabel[appSleepPolicy]}
                    </GlassButton>
                  </div>
                )}
              </div>
            );
          })}
          </div>
        </GlassCard>

        {/* 2. Recent Automated & Manual Actions (Matches Desktop) */}
        <GlassCard className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-cyan-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Recent Automated Actions
            </h4>
          </div>
          <div className="text-center py-4 text-slate-400 text-xs font-mono">
            No automated actions recorded yet.
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Recent Manual Actions
            </h4>
          </div>
          <div className="text-center py-4 text-slate-400 text-xs font-mono">
            No manual actions recorded yet.
          </div>
        </GlassCard>
      </div>

      {/* New Rule Modal Dialog */}
      {isNewRuleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div className="w-full max-w-md p-5 rounded-2xl bg-white dark:bg-[#0c101c] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Create Automation Rule</h3>
              <button
                type="button"
                onClick={() => setIsNewRuleModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Rule Name</label>
                <input
                  type="text"
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  placeholder="e.g. Heavy Workload RAM Guard"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Trigger</label>
                <input
                  type="text"
                  value={newRuleTrigger}
                  onChange={(e) => setNewRuleTrigger(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Action</label>
                <select
                  value={newRuleAction}
                  onChange={(e) => setNewRuleAction(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                >
                  <option value="HibernateBackgroundApps">Hibernate Background Apps</option>
                  <option value="UnloadBrowserTabs">Unload Idle Browser Tabs</option>
                  <option value="PurgeRamCaches">Purge RAM Caches</option>
                  <option value="NotifyOnly">Notify Only</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <GlassButton size="sm" variant="secondary" onClick={() => setIsNewRuleModalOpen(false)}>
                Cancel
              </GlassButton>
              <GlassButton size="sm" variant="volt" onClick={handleSaveNewRule} disabled={!newRuleName.trim()}>
                Save Rule
              </GlassButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
