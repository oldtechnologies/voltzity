import React, { useState } from 'react';
import { MobileDashboardView } from './views/MobileDashboardView';
import { MediaCleanerView } from './views/MediaCleanerView';
import { MobileNetworkView } from './views/MobileNetworkView';
import { RemoteControlView } from './views/RemoteControlView';
import { MobileAutoPilotView } from './views/MobileAutoPilotView';
import { MobileSettingsView } from './views/MobileSettingsView';
import { MobileBatteryView } from './views/MobileBatteryView';
import { MobileCpuView } from './views/MobileCpuView';
import { MobileAppsView } from './views/MobileAppsView';
import { MobileBrowserView } from './views/MobileBrowserView';
import { MobileProfileModal, MobileUserProfile } from './components/MobileProfileModal';
import { MobileAuthModal } from './components/MobileAuthModal';
import { MobileSyncProvider } from './context/MobileSyncContext';
import { VoltLogo, SubscriptionModal } from '@voltzity/ui';
import {
  Gauge,
  Cpu,
  Layers,
  Bot,
  Settings,
  BatteryCharging,
  HardDrive,
  Wifi,
  AppWindow,
  Compass,
  Smartphone,
  ChevronDown,
} from 'lucide-react';

/**
 * Mobile primary navigation surface identifiers.
 */
export type MobileMainTab = 'dashboard' | 'system' | 'misc' | 'smart' | 'settings';

/**
 * Sub-surfaces under the SYSTEM category (strictly alphabetized).
 */
export type SystemSubTab = 'battery' | 'cpu' | 'memory' | 'network' | 'storage';

/**
 * Sub-surfaces under the MISC category (strictly alphabetized).
 */
export type MiscSubTab = 'apps' | 'browser';

/**
 * Sub-surfaces under the SMART category (matching desktop Auto Pilot and Mobile Sync).
 */
export type SmartSubTab = 'autopilot' | 'phone';

/**
 * Default mobile user profile configuration for guest free-tier mode.
 */
const DEFAULT_GUEST_USER: MobileUserProfile = {
  uid: 'guest_mobile',
  username: 'guest',
  name: 'Guest User',
  email: 'guest@voltzity.local',
  role: 'free',
  baseRole: 'free',
  provider: 'guest',
  hasChangedUsername: false,
};

/**
 * Internal Mobile Application Content Shell.
 * Provides views, responsive notch header with interactive profile pill,
 * persistent sub-tabs, flexible layout for foldables and tablets, and bottom tab navigation.
 *
 * @returns Mobile Shell React Element.
 */
const MobileAppContent: React.FC = () => {
  /** Active primary navigation surface */
  const [activeTab, setActiveTab] = useState<MobileMainTab>('dashboard');
  /** Active sub-view under the SYSTEM section */
  const [systemTab, setSystemTab] = useState<SystemSubTab>('cpu');
  /** Active sub-view under the MISC section */
  const [miscTab, setMiscTab] = useState<MiscSubTab>('apps');
  /** Active sub-view under the SMART section */
  const [smartTab, setSmartTab] = useState<SmartSubTab>('autopilot');
  /** Profile modal visibility state */
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  /** Authentication modal visibility state */
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  /** Pro subscription modal visibility state */
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState<boolean>(false);

  /** Authenticated user profile state (persisted in localStorage or default guest) */
  const [user, setUser] = useState<MobileUserProfile>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('voltzity_user_profile');
        if (stored) {
          const parsed = JSON.parse(stored);
          return {
            ...DEFAULT_GUEST_USER,
            ...parsed,
          };
        }
      } catch {
        // Fallback to default
      }
    }
    return DEFAULT_GUEST_USER;
  });

  /** Saves updated user profile to localStorage */
  const handleSaveProfile = (updated: MobileUserProfile): void => {
    setUser(updated);
    try {
      localStorage.setItem('voltzity_user_profile', JSON.stringify(updated));
    } catch {
      // Storage unavailable fallback
    }
  };

  /** Whether the active mobile user holds Pro entitlement */
  const isPro: boolean =
    user.role === 'pro' || user.role === 'developer' || user.role === 'admin';

  /**
   * Opens the appropriate upgrade gate: Login modal for guest users,
   * or Subscription modal for signed-in free users.
   *
   * @returns void
   */
  const handleProUpgrade = (): void => {
    if (user.provider === 'guest' || user.uid === 'guest_mobile') {
      setIsAuthModalOpen(true);
    } else {
      setIsSubscriptionModalOpen(true);
    }
  };

  /** Switches user role and persists changes */
  const handleChangeRole = (newRole: 'free' | 'pro' | 'developer' | 'admin'): void => {
    const updated: MobileUserProfile = {
      ...user,
      role: newRole,
    };
    handleSaveProfile(updated);
  };

  /** Handles the 1-time lifetime username change */
  const handleUpdateUsername = (newUsername: string): void => {
    const updated: MobileUserProfile = {
      ...user,
      username: newUsername,
      hasChangedUsername: true,
    };
    handleSaveProfile(updated);
  };

  /** Signs out active user into free guest mode */
  const handleSignOut = (): void => {
    handleSaveProfile(DEFAULT_GUEST_USER);
    setIsProfileModalOpen(false);
  };

  /** Handles clicking the top-right profile button */
  const handleProfileButtonClick = (): void => {
    if (user.provider === 'guest') {
      setIsAuthModalOpen(true);
    } else {
      setIsProfileModalOpen(true);
    }
  };

  /**
   * Handles navigation routing from summary cards in the dashboard.
   *
   * @param surface - Target primary tab surface.
   * @param subView - Target sub-view if applicable.
   * @returns void
   */
  const handleNavigate = (
    surface: 'system' | 'misc' | 'smart' | 'cleaner' | 'network' | 'settings',
    subView?: string
  ): void => {
    if (surface === 'network') {
      setActiveTab('system');
      setSystemTab('network');
      return;
    }

    if (surface === 'cleaner') {
      setActiveTab('system');
      setSystemTab('storage');
      return;
    }

    if (surface === 'smart') {
      setActiveTab('smart');
      if (subView === 'phone') {
        setSmartTab('phone');
      } else {
        setSmartTab('autopilot');
      }
      return;
    }

    if (surface === 'system') {
      setActiveTab('system');
      if (subView && ['battery', 'cpu', 'memory', 'network', 'storage'].includes(subView)) {
        setSystemTab(subView as SystemSubTab);
      }
      return;
    }

    if (surface === 'misc') {
      setActiveTab('misc');
      if (subView && ['apps', 'browser'].includes(subView)) {
        setMiscTab(subView as MiscSubTab);
      }
      return;
    }

    setActiveTab(surface as MobileMainTab);
  };

  const isGuest: boolean = user.provider === 'guest';

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-100 dark:bg-[#070a10] text-slate-900 dark:text-slate-100 select-none">
      {/* 1. Mobile Top Header with Notch / Foldable & Tablet Responsive Container */}
      <header
        style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 42px)' }}
        className="px-4 pb-3 border-b border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#070a10]/95 backdrop-blur-xl shrink-0 z-30"
      >
        <div className="w-full max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <VoltLogo size={22} withGlow={true} />
            <div className="flex items-baseline gap-1.5 leading-none">
              <span className="font-black text-xs tracking-tight text-slate-900 dark:text-white">
                VOLTZITY
              </span>
              <span className="text-[9px] text-slate-500 dark:text-slate-400 font-mono">v0.0.1</span>
            </div>
          </div>

          {/* Profile Avatar & Role Indicator Button (Opens Auth Modal if Guest; Profile Modal if Signed In) */}
          <button
            type="button"
            onClick={handleProfileButtonClick}
            className="h-8 flex items-center gap-1.5 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-[#121829] dark:hover:bg-[#182035] border border-slate-300 dark:border-white/15 dark:hover:border-volt-400/50 transition-all shadow-sm cursor-pointer"
          >
            <div className="w-5 h-5 rounded-md bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 text-[10px] font-black flex items-center justify-center shadow-sm shrink-0">
              {isGuest ? 'G' : user.username ? user.username.charAt(0).toUpperCase() : user.name.charAt(0).toUpperCase()}
            </div>
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[85px]">
              {isGuest ? 'Sign In' : user.username ? `@${user.username}` : user.name}
            </span>
            <span
              className={`text-[9px] uppercase font-mono px-1.5 py-0.5 rounded font-bold ${
                isGuest
                  ? 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300'
                  : user.role === 'admin'
                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                  : user.role === 'developer'
                  ? 'bg-purple-500/15 text-purple-700 dark:text-purple-400'
                  : user.role === 'pro'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-volt-400'
                  : 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300'
              }`}
            >
              {isGuest ? 'GUEST' : user.role}
            </span>
            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
          </button>
        </div>
      </header>

      {/* 2. Sub-Navigation Bar for SYSTEM Category */}
      {activeTab === 'system' && (
        <div className="border-b border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-[#0c101c]/90 px-4 py-2 shrink-0">
          <div className="w-full max-w-4xl mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(['battery', 'cpu', 'memory', 'network', 'storage'] as SystemSubTab[]).map((tab: SystemSubTab) => {
              const isActive: boolean = systemTab === tab;
              const label: string = tab.charAt(0).toUpperCase() + tab.slice(1);
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSystemTab(tab)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm dark:shadow-volt'
                      : 'bg-white/80 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab === 'battery' && <BatteryCharging className="w-3 h-3" />}
                  {tab === 'cpu' && <Cpu className="w-3 h-3" />}
                  {tab === 'memory' && <Gauge className="w-3 h-3" />}
                  {tab === 'network' && <Wifi className="w-3 h-3" />}
                  {tab === 'storage' && <HardDrive className="w-3 h-3" />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sub-Navigation Bar for MISC Category */}
      {activeTab === 'misc' && (
        <div className="border-b border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-[#0c101c]/90 px-4 py-2 shrink-0">
          <div className="w-full max-w-4xl mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(['apps', 'browser'] as MiscSubTab[]).map((tab: MiscSubTab) => {
              const isActive: boolean = miscTab === tab;
              const label: string = tab.charAt(0).toUpperCase() + tab.slice(1);
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setMiscTab(tab)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm dark:shadow-volt'
                      : 'bg-white/80 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab === 'apps' && <AppWindow className="w-3 h-3" />}
                  {tab === 'browser' && <Compass className="w-3 h-3" />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sub-Navigation Bar for SMART Category */}
      {activeTab === 'smart' && (
        <div className="border-b border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-[#0c101c]/90 px-4 py-2 shrink-0">
          <div className="w-full max-w-4xl mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setSmartTab('autopilot')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                smartTab === 'autopilot'
                  ? 'bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm dark:shadow-volt'
                  : 'bg-white/80 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Bot className="w-3 h-3" />
              <span>Auto Pilot</span>
            </button>

            <button
              type="button"
              onClick={() => setSmartTab('phone')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                smartTab === 'phone'
                  ? 'bg-emerald-600 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm dark:shadow-volt'
                  : 'bg-white/80 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Smartphone className="w-3 h-3" />
              <span>Mobile Sync</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. Main Viewport Container (Adaptive Max-Width for Foldables and Tablets) */}
      <main className="flex-1 overflow-y-auto p-4 bg-slate-100 dark:bg-[#070a10]">
        <div className="w-full max-w-4xl mx-auto space-y-4">
          {activeTab === 'dashboard' && <MobileDashboardView onNavigate={handleNavigate} />}

          {activeTab === 'system' && (
            <>
              {systemTab === 'battery' && <MobileBatteryView />}
              {systemTab === 'cpu' && <MobileCpuView />}
              {systemTab === 'memory' && <MobileDashboardView onNavigate={handleNavigate} />}
              {systemTab === 'network' && <MobileNetworkView />}
              {systemTab === 'storage' && <MediaCleanerView />}
            </>
          )}

          {activeTab === 'misc' && (
            <>
              {miscTab === 'apps' && <MobileAppsView />}
              {miscTab === 'browser' && <MobileBrowserView />}
            </>
          )}

          {activeTab === 'smart' && (
            <>
              {smartTab === 'autopilot' && (
                <MobileAutoPilotView
                  role={user.role}
                  onUpgrade={handleProUpgrade}
                />
              )}
              {smartTab === 'phone' && (
                <RemoteControlView
                  isPro={isPro}
                  onUpgrade={handleProUpgrade}
                />
              )}
            </>
          )}

          {activeTab === 'settings' && (
            <MobileSettingsView
              role={user.role}
              baseRole={user.baseRole}
              isGuest={user.provider === 'guest' || user.uid === 'guest_mobile'}
              userEmail={user.email}
              userName={user.name}
              onRequireAccount={() => setIsAuthModalOpen(true)}
              onChangeRole={
                user.provider === 'guest' ||
                user.uid === 'guest_mobile' ||
                (user.baseRole !== 'developer' && user.baseRole !== 'admin')
                  ? undefined
                  : handleChangeRole
              }
            />
          )}
        </div>
      </main>

      {/* 4. Bottom Mobile Navigation Bar (Centered & Flexible for Tablets/Duo) */}
      <nav
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 14px)' }}
        className="shrink-0 bg-white/95 dark:bg-[#0c101c]/95 backdrop-blur-xl border-t border-slate-200 dark:border-white/10 py-2 z-40 px-4"
      >
        <div className="w-full max-w-xl mx-auto flex items-center justify-around">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'dashboard'
                ? 'text-emerald-600 dark:text-volt-400 font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Gauge className="w-4 h-4" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('system')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'system'
                ? 'text-emerald-600 dark:text-volt-400 font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>System</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('misc')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'misc'
                ? 'text-emerald-600 dark:text-volt-400 font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Misc</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('smart')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'smart'
                ? 'text-emerald-600 dark:text-volt-400 font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>Smart</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'text-emerald-600 dark:text-volt-400 font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </button>
        </div>
      </nav>

      {/* Profile Modal */}
      <MobileProfileModal
        isOpen={isProfileModalOpen}
        user={user}
        onClose={() => setIsProfileModalOpen(false)}
        onOpenSignIn={() => setIsAuthModalOpen(true)}
        onUpdateUsername={handleUpdateUsername}
        onSignOut={handleSignOut}
      />

      {/* Pro Subscription Modal ($0.99/mo or $9.99/yr) */}
      <SubscriptionModal
        isOpen={isSubscriptionModalOpen}
        onClose={() => setIsSubscriptionModalOpen(false)}
        onSubscribe={() => {
          const isGuestUser = user.provider === 'guest' || user.uid === 'guest_mobile';
          if (isGuestUser) {
            setIsSubscriptionModalOpen(false);
            setIsAuthModalOpen(true);
          } else {
            handleChangeRole('pro');
            setIsSubscriptionModalOpen(false);
          }
        }}
      />

      {/* Authentication Modal */}
      <MobileAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLogin={(newUser) => {
          handleSaveProfile(newUser);
          setIsAuthModalOpen(false);
        }}
      />
    </div>
  );
};

/**
 * Master Mobile Shell Application Component.
 * Wraps content with persistent MobileSyncProvider so socket connections survive tab switching.
 *
 * @returns Root mobile application component.
 */
export const App: React.FC = () => {
  return (
    <MobileSyncProvider>
      <MobileAppContent />
    </MobileSyncProvider>
  );
};

export default App;
