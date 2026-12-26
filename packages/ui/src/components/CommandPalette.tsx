import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Zap, Layers, Trash2, Copy, Code, SunMoon, Crown, BatteryCharging, Cpu, Wifi, AppWindow, Bot, Smartphone, Settings } from 'lucide-react';
import { GlassCard } from './GlassCard';

/**
 * An individual command action inside the palette.
 */
export interface CommandAction {
  /** Unique action identifier. */
  id: string;
  /** Primary label. */
  title: string;
  /** Secondary descriptive explanation. */
  subtitle?: string;
  /** Category grouping (e.g., 'Optimization', 'Storage', 'System'). */
  category: string;
  /** Optional icon element. */
  icon?: React.ReactNode;
  /** Callback triggered when action is selected. */
  onSelect: () => void;
  /** Whether this action is locked behind Pro license. */
  proOnly?: boolean;
}

/**
 * Props for the CommandPalette component.
 */
export interface CommandPaletteProps {
  /** Whether the command palette is currently visible. */
  isOpen: boolean;
  /** Callback to close the palette. */
  onClose: () => void;
  /** Custom list of available command actions. */
  actions?: CommandAction[];
  /** Optional callback to navigate to a target application view. */
  onNavigate?: (view: string) => void;
  /** Optional callback to toggle application theme. */
  onToggleTheme?: () => void;
  /** Optional callback to toggle developer demo Pro mode. */
  onToggleDemoPro?: () => void;
  /** Whether the active user holds Pro entitlement. */
  isPro?: boolean;
  /** Callback triggered when a non-Pro user selects a PRO-only action. */
  onUpgrade?: () => void;
}

/** Shared stable empty actions array to prevent memo invalidation when prop is omitted. */
const EMPTY_ACTIONS: CommandAction[] = [];

/**
 * Keyboard-first Command Palette (`Cmd+K` / `Ctrl+K`) for instant system actions.
 *
 * @param props - Component configuration properties.
 * @returns Animated Command Palette overlay dialog.
 */
export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  actions = EMPTY_ACTIONS,
  onNavigate,
  onToggleTheme,
  onToggleDemoPro,
  isPro = false,
  onUpgrade,
}) => {
  /** Search query state */
  const [query, setQuery] = useState('');
  /** Active selected item index for keyboard navigation */
  const [selectedIndex, setSelectedIndex] = useState(0);
  /** Ref tracking latest selectedIndex so keydown listener does not re-bind on navigation. */
  const selectedIndexRef = React.useRef(selectedIndex);
  selectedIndexRef.current = selectedIndex;

  /** Built-in default action catalogue */
  const allActions = useMemo<CommandAction[]>(() => {
    const defaults: CommandAction[] = [
      {
        id: 'purge-ram',
        title: 'Purge RAM Working Set',
        subtitle: 'Flush inactive memory caches and compress reclaimable pages',
        category: 'Memory',
        icon: <Zap className="w-4 h-4 text-volt-400" />,
        onSelect: () => onNavigate?.('memory'),
      },
      {
        id: 'optimize-battery',
        title: 'Optimize Battery & Power Draw',
        subtitle: 'Throttle high-energy background daemons and enforce low power profile',
        category: 'Battery',
        icon: <BatteryCharging className="w-4 h-4 text-emerald-400" />,
        onSelect: () => onNavigate?.('battery'),
      },
      {
        id: 'unload-tabs',
        title: 'Unload Inactive Browser Tabs',
        subtitle: 'Safely discard tabs older than 15 minutes via tabs.discard()',
        category: 'Auto Pilot',
        icon: <Layers className="w-4 h-4 text-sky-400" />,
        onSelect: () => onNavigate?.('autopilot'),
      },
      {
        id: 'scan-junk',
        title: 'Run System & App Junk Cleaner',
        subtitle: 'Preview and clean OS caches, crash reports, and temp logs',
        category: 'Storage',
        icon: <Trash2 className="w-4 h-4 text-emerald-400" />,
        onSelect: () => onNavigate?.('storage'),
      },
      {
        id: 'scan-duplicates',
        title: 'Find Large & Duplicate Files',
        subtitle: 'Two-stage 64KB + BLAKE3 cryptographic duplicate scan',
        category: 'Storage',
        icon: <Copy className="w-4 h-4 text-purple-400" />,
        onSelect: () => onNavigate?.('storage'),
      },
      {
        id: 'developer-bloat',
        title: 'Clean Developer Bloat',
        subtitle: 'Stale node_modules, Rust target, and Xcode DerivedData',
        category: 'Storage',
        icon: <Code className="w-4 h-4 text-amber-400" />,
        onSelect: () => onNavigate?.('storage'),
        proOnly: true,
      },
    ];

    if (onNavigate) {
      defaults.push(
        {
          id: 'nav-cpu',
          title: 'Open CPU Telemetry',
          subtitle: 'Inspect per-core utilization and active CPU consumers',
          category: 'Vitals',
          icon: <Cpu className="w-4 h-4 text-sky-400" />,
          onSelect: () => onNavigate('cpu'),
        },
        {
          id: 'nav-network',
          title: 'Open Network Monitor',
          subtitle: 'Inspect interface throughput and active connections',
          category: 'Vitals',
          icon: <Wifi className="w-4 h-4 text-cyan-400" />,
          onSelect: () => onNavigate('network'),
        },
        {
          id: 'nav-apps',
          title: 'Open Apps Manager',
          subtitle: 'Pause, hibernate, or uninstall running applications',
          category: 'Cleanup',
          icon: <AppWindow className="w-4 h-4 text-emerald-400" />,
          onSelect: () => onNavigate('apps'),
        },
        {
          id: 'nav-autopilot',
          title: 'Open Auto Pilot',
          subtitle: 'Configure automated rules and global app sleep policy',
          category: 'Automation',
          icon: <Bot className="w-4 h-4 text-volt-400" />,
          onSelect: () => onNavigate('autopilot'),
        },
        {
          id: 'nav-sync',
          title: 'Open Mobile Sync',
          subtitle: 'Pair and monitor connected Android devices',
          category: 'Automation',
          icon: <Smartphone className="w-4 h-4 text-purple-400" />,
          onSelect: () => onNavigate('sync'),
        },
        {
          id: 'nav-settings',
          title: 'Open Settings',
          subtitle: 'Preferences, safety whitelist, account, and updates',
          category: 'System',
          icon: <Settings className="w-4 h-4 text-slate-400" />,
          onSelect: () => onNavigate('settings'),
        }
      );
    }

    if (onToggleTheme) {
      defaults.push({
        id: 'toggle-theme',
        title: 'Toggle Color Theme',
        subtitle: 'Switch between Light and Dark mode',
        category: 'System',
        icon: <SunMoon className="w-4 h-4 text-slate-300" />,
        onSelect: onToggleTheme,
      });
    }

    if (onToggleDemoPro) {
      defaults.push({
        id: 'toggle-demo-pro',
        title: 'Toggle Developer Pro Demo Mode',
        subtitle: 'Simulate Free vs Pro entitlement states',
        category: 'System',
        icon: <Crown className="w-4 h-4 text-volt-400" />,
        onSelect: onToggleDemoPro,
      });
    }

    return [...defaults, ...actions];
  }, [actions, onNavigate, onToggleTheme, onToggleDemoPro]);

  /** Filtered actions matching search query */
  const filteredActions = useMemo(() => {
    if (!query.trim()) return allActions;
    const lower = query.toLowerCase();
    return allActions.filter(
      (a) =>
        a.title.toLowerCase().includes(lower) ||
        (a.subtitle && a.subtitle.toLowerCase().includes(lower)) ||
        a.category.toLowerCase().includes(lower)
    );
  }, [allActions, query]);

  // Reset query and index when palette closes
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Reset index when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  /**
   * Executes a command action or triggers the upgrade flow for locked PRO-only actions.
   *
   * @param action - Selected command action.
   * @returns void
   */
  const executeAction = useCallback(
    (action: CommandAction): void => {
      if (action.proOnly && !isPro) {
        if (onUpgrade) onUpgrade();
        onClose();
        return;
      }
      action.onSelect();
      onClose();
    },
    [isPro, onUpgrade, onClose]
  );

  // Handle keyboard navigation inside palette
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(filteredActions.length, 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredActions.length) % Math.max(filteredActions.length, 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = filteredActions[selectedIndexRef.current];
        if (selected) {
          executeAction(selected);
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredActions, executeAction, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 p-4">
          {/* Frosted Background Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-md"
          />

          {/* Palette Dialog Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ type: 'spring', damping: 28, stiffness: 400 }}
            className="relative z-10 w-full max-w-xl"
          >
            <GlassCard glow="volt" className="p-0 overflow-hidden shadow-2xl">
              {/* Search Bar Input */}
              <div className="flex items-center px-4 py-3.5 border-b border-white/10 gap-3">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type a command or search actions..."
                  className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                />
                <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono rounded bg-white/10 text-slate-400">
                  ESC
                </kbd>
              </div>

              {/* Action List */}
              <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                {filteredActions.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No matching commands found.
                  </div>
                ) : (
                  filteredActions.map((action, idx) => {
                    const isSelected = idx === selectedIndex;
                    return (
                      <div
                        key={action.id}
                        onClick={() => executeAction(action)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-volt-400/15 border border-volt-400/30'
                            : 'hover:bg-white/5 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-1.5 rounded-lg bg-white/5 shrink-0">
                            {action.icon}
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                              {action.title}
                              {action.proOnly && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-volt-400/20 text-volt-400 border border-volt-400/30">
                                  PRO
                                </span>
                              )}
                            </div>
                            {action.subtitle && (
                              <div className="text-[11px] text-slate-400 truncate max-w-sm">
                                {action.subtitle}
                              </div>
                            )}
                          </div>
                        </div>
                        <span className="text-[10px] uppercase font-mono tracking-wider px-2 py-0.5 rounded bg-white/5 text-slate-400">
                          {action.category}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </GlassCard>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
