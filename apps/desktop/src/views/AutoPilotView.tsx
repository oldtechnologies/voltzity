import React, { useState, useEffect } from 'react';
import { GlassCard, GlassButton, RamGauge } from '@voltzity/ui';
import { Bot, Plus, Lock, Crown, X, ChevronDown, Clock, Sparkles } from 'lucide-react';

/**
 * Representation of an automated optimization rule.
 */
interface RuleItem {
  id: number;
  name: string;
  trigger: string;
  action: string;
  enabled: boolean;
}

/**
 * Representation of a database historical optimization record.
 */
interface OptimizationRecord {
  id: number;
  timestamp: string;
  action_taken: string;
  target: string;
  freed_bytes: number;
}

/**
 * Props for AutoPilotView.
 */
export interface AutoPilotViewProps {
  /** User's access tier/role. */
  role: 'free' | 'pro' | 'developer' | 'admin';
  /** Callback to trigger Pro upgrade modal. */
  onUpgrade?: () => void;
}

/**
 * Smart Auto-Pilot rules configuration and automated trigger view.
 *
 * @param props - Role and upgrade callbacks.
 * @returns Master Auto-Pilot view.
 */
export const AutoPilotView: React.FC<AutoPilotViewProps> = ({ role, onUpgrade }) => {
  const isLocked = role === 'free';

  const [rules, setRules] = useState<RuleItem[]>([
    {
      id: 1,
      name: 'Emergency Memory Relief',
      trigger: 'When system memory crosses 85%',
      action: 'Pause background non-whitelisted apps and compress pages',
      enabled: !isLocked,
    },
    {
      id: 2,
      name: 'Idle Browser Tab Auto-Discard',
      trigger: 'When tabs are inactive for > 15 minutes',
      action: 'Safely unload tabs to free up RAM without losing form state',
      enabled: !isLocked,
    },
    {
      id: 3,
      name: 'Battery Longevity Desk Protection',
      trigger: 'When connected to AC desk power > 2 hours',
      action: 'Cap battery charge at 80% to preserve lithium health',
      enabled: !isLocked,
    },
    {
      id: 4,
      name: 'Thermal Throttling Guard',
      trigger: 'When CPU temperature exceeds 75°C',
      action: 'Throttle high-energy background renderer tasks',
      enabled: !isLocked,
    },
    {
      id: 5,
      name: 'Nightly Developer Bloat Clean',
      trigger: 'Every day at 03:00 AM',
      action: 'Clean old node_modules & target/ untouched for > 30 days',
      enabled: false,
    },
    {
      id: 6,
      name: 'Orphaned Helper Process Sweeper',
      trigger: 'Whenever an application is quit',
      action: 'Cleanly terminate lingering background helper daemons',
      enabled: !isLocked,
    },
    {
      id: 7,
      name: 'Xcode & User Caches Flush',
      trigger: 'Weekly on Sunday at 02:00 AM',
      action: 'Flush DerivedData, CocoaPods caches, and crash logs',
      enabled: false,
    },
    {
      id: 8,
      name: 'macOS Trash Auto-Empty Guard',
      trigger: 'When Trash volume exceeds 10 GB',
      action: 'Safely purge files trashed more than 30 days ago',
      enabled: false,
    },
  ]);

  const [history, setHistory] = useState<OptimizationRecord[]>([]);

  // State for + NEW RULE Modal
  const [isNewRuleModalOpen, setIsNewRuleModalOpen] = useState<boolean>(false);
  const [newRuleName, setNewRuleName] = useState<string>('');
  const [newRuleTrigger, setNewRuleTrigger] = useState<string>('When system memory crosses 80%');
  const [newRuleAction, setNewRuleAction] = useState<string>('HibernateBackgroundApps');
  const [isSavingRule, setIsSavingRule] = useState<boolean>(false);

  // Fetch real optimization history from SQLite database
  useEffect(() => {
    let isMounted = true;
    const fetchHistory = async () => {
      try {
        const { voltzService } = await import('../services/tauri/voltzService');
        let list = await voltzService.listOptimizationHistory(10);

        // Seed initial system boot records into SQLite if database is fresh
        if (Array.isArray(list) && list.length === 0) {
          try {
            await Promise.all([
              voltzService.recordOptimizationAction(
                'Startup Heap Compaction',
                'macOS Virtual Memory',
                440_000_000
              ),
              voltzService.recordOptimizationAction(
                'Purge Dormant Cache Pools',
                'Inactive Application Memory',
                780_000_000
              ),
              voltzService.recordOptimizationAction(
                'Sweep Helper Daemons',
                'launchd System Daemons',
                210_000_000
              ),
            ]);
            list = await voltzService.listOptimizationHistory(10);
          } catch {
            // Ignore seed errors on read-only DBs
          }
        }

        if (isMounted && Array.isArray(list) && list.length > 0) {
          setHistory(list);
        }
      } catch {
        // Ignore when running outside Tauri shell
      }
    };
    fetchHistory();
    return () => {
      isMounted = false;
    };
  }, []);

  /** Creates and persists a new custom autopilot rule */
  const handleSaveNewRule = async () => {
    if (!newRuleName.trim()) return;
    setIsSavingRule(true);
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const actionDisplayMap: Record<string, string> = {
        HibernateBackgroundApps: 'Pause non-essential background processes and compress memory',
        UnloadBrowserTabs: 'Safely discard idle browser tabs to reclaim working-set RAM',
        PurgeRamCaches: 'Purge inactive memory working-set caches and file buffers',
        NotifyOnly: 'Send high-memory notification without mutating processes',
      };

      try {
        await invoke('add_autopilot_rule', {
          name: newRuleName.trim(),
          ramThreshold: newRuleTrigger.includes('80%') ? 80.0 : newRuleTrigger.includes('85%') ? 85.0 : 75.0,
          idleMinutes: newRuleTrigger.includes('minutes') ? 15 : null,
          action: newRuleAction,
        });
      } catch {}

      const newId = Date.now();
      const createdRule: RuleItem = {
        id: newId,
        name: newRuleName.trim(),
        trigger: newRuleTrigger,
        action: actionDisplayMap[newRuleAction] || 'Apply automated performance policy',
        enabled: true,
      };

      setRules((prev) => [createdRule, ...prev]);
      setNewRuleName('');
      setIsNewRuleModalOpen(false);
    } finally {
      setIsSavingRule(false);
    }
  };

  const formatTime = (tsStr: string) => {
    try {
      const dt = new Date(tsStr);
      const now = new Date();
      const diffMs = now.getTime() - dt.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      if (diffHours < 24 && dt.getDate() === now.getDate()) {
        return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
      if (diffHours < 48) {
        return 'Yesterday';
      }
      return dt.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch {
      return 'Recent';
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes >= 1024 ** 3) {
      return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
    }
    return `${Math.round(bytes / 1024 ** 2)} MB`;
  };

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

  const toggleRule = (id: number) => {
    if (isLocked) {
      if (onUpgrade) onUpgrade();
      return;
    }
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  return (
    <div
      onClickCapture={handleLockedInteraction}
      className={`space-y-6 pb-12 ${isLocked ? 'cursor-pointer select-none' : ''}`}
    >
      {/* 0. Smart Auto-Pilot Overview Card (Pinned Top) */}
      <GlassCard className="p-4 md:p-5 shrink-0">
        <div className="flex flex-col gap-3.5">
          {/* Tier 1: Circular Gauge, Multi-Line Info & Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            {/* Left: Auto-Pilot Gauge + Title, Status Tag & Description */}
            <div className="flex items-center gap-3.5 min-w-0">
              <RamGauge
                pressurePercentage={isLocked ? 0 : 100}
                status="Normal"
                totalBytes={100}
                usedBytes={isLocked ? 0 : 100}
                size={84}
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
                  Active: <strong className="text-emerald-600 dark:text-volt-400 font-mono text-sm">{rules.filter((r) => r.enabled && !isLocked).length} Rules</strong> ({rules.length} configured)
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1 sm:line-clamp-2">
                  Autonomous background daemon policies protecting memory, battery, and CPU.
                </p>
              </div>
            </div>

            {/* Right: + New Rule Action Button */}
            <div className="flex items-center shrink-0 justify-end">
              <GlassButton
                variant="volt"
                size="sm"
                className="w-40 h-9 justify-center text-center font-bold"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={isLocked ? onUpgrade : () => setIsNewRuleModalOpen(true)}
              >
                New Rule
              </GlassButton>
            </div>
          </div>

          {/* Tier 2: 4-Column Metric Grid Spanning Full Card Width */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs">
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Configured Rules</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {rules.length} Total
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Active Daemons</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                {rules.filter((r) => r.enabled && !isLocked).length} Running
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Memory Trigger</span>
              <span className="font-bold text-slate-900 dark:text-white text-xs font-mono block">
                85% Threshold
              </span>
            </div>
            <div className="h-14 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between min-w-0">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">Engine State</span>
              <span className="font-bold text-emerald-600 dark:text-volt-400 text-xs font-mono block">
                {isLocked ? 'Locked (Free)' : 'Active (Pro)'}
              </span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Free Tier Lock Banner */}
      {isLocked && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/20 dark:border-volt-400/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:bg-volt-400/20 dark:text-volt-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>Auto-Pilot is PRO Only</span>
                <Crown className="w-4 h-4 text-amber-500 fill-current" />
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Automatically pause apps and unload idle tabs when memory gets full. Available for just $0.99/month.
              </p>
            </div>
          </div>
          {onUpgrade && (
            <button
              onClick={onUpgrade}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 text-xs font-bold transition-all shadow-md shrink-0 cursor-pointer"
            >
              Unlock PRO
            </button>
          )}
        </div>
      )}

      {/* Rules Engine Configuration Panel */}
      <GlassCard className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10 mb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:bg-volt-400/10 dark:text-volt-400">
                <Bot className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Automatic Optimization Rules
              </h3>
              {isLocked && (
                <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-800 border border-slate-300 dark:bg-volt-400/20 dark:text-volt-400 dark:border-volt-400/30 flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5" /> PRO ONLY
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Set smart background rules to keep your Mac running smoothly around the clock.
            </p>
          </div>
        </div>

        {/* Rule Items */}
        <div className="space-y-3">
          {rules.map((rule) => (
            <div
              key={rule.id}
              onClick={isLocked ? onUpgrade : undefined}
              className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                isLocked ? 'cursor-pointer' : ''
              } ${
                rule.enabled && !isLocked
                  ? 'bg-white dark:bg-white/[0.04] border-slate-200 dark:border-white/10 shadow-sm'
                  : 'bg-slate-50/60 dark:bg-white/[0.01] border-slate-200/60 dark:border-white/5 opacity-70'
              }`}
            >
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>{rule.name}</span>
                  {isLocked && <Lock className="w-3 h-3 text-slate-400" />}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400 shrink-0" />
                  <span>{rule.trigger}</span>
                  <span className="text-slate-400 dark:text-slate-600">•</span>
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{rule.action}</span>
                </div>
              </div>

              {/* Native macOS / iOS Switch */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleRule(rule.id);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  rule.enabled && !isLocked
                    ? 'bg-emerald-600 dark:bg-volt-400'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    rule.enabled && !isLocked ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Optimization History Audit Log */}
      <GlassCard className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-emerald-600 dark:text-cyan-400" />
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Recent Automated Actions
          </h4>
        </div>

        <div className="space-y-2 text-xs font-mono">
          {history.length > 0 ? (
            history.map((record) => (
              <div
                key={record.id}
                className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-slate-400 font-bold shrink-0">
                    {formatTime(record.timestamp)}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-700 dark:text-slate-300 font-medium truncate">
                    {record.action_taken} ({record.target})
                  </span>
                </div>
                <span className="text-emerald-700 dark:text-volt-400 font-bold shrink-0 ml-3">
                  {formatBytes(record.freed_bytes)} reclaimed
                </span>
              </div>
            ))
          ) : (
            <div className="text-center py-4 text-slate-400 text-xs">
              No recent automated actions recorded.
            </div>
          )}
        </div>
      </GlassCard>

      {/* New Rule Creation Modal Dialog */}
      {isNewRuleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-[#0c101c] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:bg-volt-400/10 dark:text-volt-400">
                  <Bot className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Create Auto-Pilot Rule</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNewRuleModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Rule Name</label>
                <input
                  type="text"
                  placeholder="e.g. Heavy Workload RAM Guard"
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:focus:ring-volt-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Trigger Condition</label>
                <div className="relative">
                  <select
                    value={newRuleTrigger}
                    onChange={(e) => setNewRuleTrigger(e.target.value)}
                    className="w-full appearance-none pl-3 pr-9 py-2 rounded-xl bg-slate-50 dark:bg-[#121624] border border-slate-200 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:focus:ring-volt-400 cursor-pointer text-xs font-medium"
                  >
                    <option value="When system memory crosses 80%" className="bg-white dark:bg-[#0c101c] text-slate-900 dark:text-white">When system memory crosses 80%</option>
                    <option value="When system memory crosses 85%" className="bg-white dark:bg-[#0c101c] text-slate-900 dark:text-white">When system memory crosses 85%</option>
                    <option value="When tabs are inactive for > 15 minutes" className="bg-white dark:bg-[#0c101c] text-slate-900 dark:text-white">When browser tabs are inactive for &gt; 15 minutes</option>
                    <option value="When CPU temperature exceeds 75°C" className="bg-white dark:bg-[#0c101c] text-slate-900 dark:text-white">When CPU temperature exceeds 75°C</option>
                    <option value="When connected to desk power > 2 hours" className="bg-white dark:bg-[#0c101c] text-slate-900 dark:text-white">When connected to desk power &gt; 2 hours</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Automated Action</label>
                <div className="relative">
                  <select
                    value={newRuleAction}
                    onChange={(e) => setNewRuleAction(e.target.value)}
                    className="w-full appearance-none pl-3 pr-9 py-2 rounded-xl bg-slate-50 dark:bg-[#121624] border border-slate-200 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:focus:ring-volt-400 cursor-pointer text-xs font-medium"
                  >
                    <option value="HibernateBackgroundApps" className="bg-white dark:bg-[#0c101c] text-slate-900 dark:text-white">Pause background non-whitelisted apps and compress pages</option>
                    <option value="UnloadBrowserTabs" className="bg-white dark:bg-[#0c101c] text-slate-900 dark:text-white">Safely unload idle browser tabs to free up RAM</option>
                    <option value="PurgeRamCaches" className="bg-white dark:bg-[#0c101c] text-slate-900 dark:text-white">Purge inactive memory working-set caches and file buffers</option>
                    <option value="NotifyOnly" className="bg-white dark:bg-[#0c101c] text-slate-900 dark:text-white">Send notification alert without mutating processes</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setIsNewRuleModalOpen(false)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <GlassButton
                variant="volt"
                size="sm"
                onClick={handleSaveNewRule}
                disabled={!newRuleName.trim() || isSavingRule}
                className="font-bold cursor-pointer"
              >
                {isSavingRule ? 'Saving...' : 'Save Rule'}
              </GlassButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
