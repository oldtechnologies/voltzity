import React, { useEffect, useState } from 'react';
import { MobileVitalsView } from './views/MobileVitalsView';
import { MobileCleanupView } from './views/MobileCleanupView';
import { RemoteControlView } from './views/RemoteControlView';
import { MobileAutoPilotView } from './views/MobileAutoPilotView';
import { MobileSettingsView } from './views/MobileSettingsView';
import { MobileProfileModal, MobileUserProfile } from './components/MobileProfileModal';
import { MobileAuthModal } from './components/MobileAuthModal';
import { MobileSyncProvider } from './context/MobileSyncContext';
import { VoltLogo, SubscriptionModal, FirebaseAuthService } from '@voltzity/ui';
import {
  Activity,
  Trash2,
  Bot,
  Settings,
  Smartphone,
  ChevronDown,
} from 'lucide-react';

/**
 * Mobile primary navigation surface identifiers matching Desktop's 4 categories.
 */
export type MobileMainTab = 'vitals' | 'cleanup' | 'automation' | 'settings';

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
  /** Active primary navigation surface (starts on Vitals -> Battery, matching Desktop) */
  const [activeTab, setActiveTab] = useState<MobileMainTab>('vitals');
  /** Active sub-tab inside Automation (Pro-only) */
  const [automationTab, setAutomationTab] = useState<'autopilot' | 'sync'>('autopilot');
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
          const isDev = Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);
          if (!isDev) {
            if (String(parsed?.uid || '').startsWith('reserved_')) {
              return DEFAULT_GUEST_USER;
            }
            return {
              ...DEFAULT_GUEST_USER,
              ...parsed,
              role: 'free',
              baseRole: 'free',
            };
          }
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

  useEffect(() => {
    let unsubAuth: (() => void) | undefined;
    try {
      unsubAuth = new FirebaseAuthService().subscribeToAuthState((profile) => {
        if (profile) {
          handleSaveProfile({
            uid: profile.uid,
            username: profile.username,
            name: profile.name,
            email: profile.email,
            role: profile.role,
            baseRole: profile.role,
            provider:
              profile.provider === 'google' || profile.provider === 'facebook'
                ? profile.provider
                : 'password',
            linkedProviders: profile.linkedProviders,
            hasChangedUsername: Boolean(profile.hasChangedUsername),
          });
        } else {
          setUser((prev) => {
            if (prev?.uid?.startsWith('reserved_')) return prev;
            if (prev?.provider === 'guest') return prev;
            try {
              localStorage.setItem('voltzity_user_profile', JSON.stringify(DEFAULT_GUEST_USER));
            } catch {}
            return DEFAULT_GUEST_USER;
          });
        }
      });
    } catch {
      // Offline or test environment fallback
    }
    return () => {
      if (unsubAuth) unsubAuth();
    };
  }, []);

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
    if (user.hasChangedUsername) return;
    const isFirebaseUser = user.provider !== 'guest' && !user.uid.startsWith('reserved_');
    if (isFirebaseUser) {
      void new FirebaseAuthService()
        .updateProfileDetails(user.uid, { username: newUsername })
        .catch(() => {});
    }
    const updated: MobileUserProfile = {
      ...user,
      username: newUsername,
      hasChangedUsername: true,
    };
    handleSaveProfile(updated);
  };

  /** Signs out active user into free guest mode */
  const handleSignOut = (): void => {
    void new FirebaseAuthService().signOut().catch(() => {});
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

      {/* 2. Main Viewport Container (Fixed Card 1 + Scrollable Card 2 matching Desktop) */}
      <main className="flex-1 min-h-0 overflow-hidden p-4 bg-slate-100 dark:bg-[#070a10] flex flex-col">
        <div className="w-full max-w-4xl mx-auto flex-1 min-h-0 flex flex-col gap-3">
          {activeTab === 'vitals' && <MobileVitalsView />}

          {activeTab === 'cleanup' && <MobileCleanupView />}

          {activeTab === 'automation' && (
            <div className="flex-1 min-h-0 flex flex-col gap-3">
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setAutomationTab('autopilot')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                    automationTab === 'autopilot'
                      ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                      : 'bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Auto Pilot</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAutomationTab('sync')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                    automationTab === 'sync'
                      ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold shadow-sm'
                      : 'bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile Sync</span>
                </button>
              </div>

              {automationTab === 'autopilot' && (
                <MobileAutoPilotView
                  role={user.role}
                  onUpgrade={handleProUpgrade}
                />
              )}
              {automationTab === 'sync' && (
                <div className="flex-1 min-h-0 overflow-y-auto">
                  <RemoteControlView
                    isPro={isPro}
                    onUpgrade={handleProUpgrade}
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="flex-1 min-h-0 overflow-y-auto">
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
            </div>
          )}
        </div>
      </main>

      {/* 3. Bottom Mobile Navigation Bar matching Desktop's 4 categories */}
      <nav
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 14px)' }}
        className="shrink-0 bg-white/95 dark:bg-[#0c101c]/95 backdrop-blur-xl border-t border-slate-200 dark:border-white/10 py-2 z-40 px-4"
      >
        <div className="w-full max-w-xl mx-auto flex items-center justify-around">
          <button
            type="button"
            onClick={() => setActiveTab('vitals')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'vitals'
                ? 'text-emerald-600 dark:text-volt-400 font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Vitals</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cleanup')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'cleanup'
                ? 'text-emerald-600 dark:text-volt-400 font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            <span>Cleanup</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('automation')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'automation'
                ? 'text-emerald-600 dark:text-volt-400 font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>Automation</span>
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
        onUpdateProfile={handleSaveProfile}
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
