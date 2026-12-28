import React, { useState, useEffect, Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import { getCurrentWindow } from '@tauri-apps/api/window';
import {
  CommandPalette,
  useTheme,
  VoltLogo,
  SubscriptionModal,
} from '@voltzity/ui';
import {
  Gauge,
  HardDrive,
  Bot,
  Smartphone,
  Settings,
  Search,
  PanelLeftClose,
  PanelLeft,
  AppWindow,
  BatteryCharging,
  Wifi,
  Cpu,
} from 'lucide-react';
const MemoryView = lazy(() => import('./views/MemoryView').then((m) => ({ default: m.MemoryView })));
const AppsView = lazy(() => import('./views/AppsView').then((m) => ({ default: m.AppsView })));
const BatteryView = lazy(() => import('./views/BatteryView').then((m) => ({ default: m.BatteryView })));
const NetworkView = lazy(() => import('./views/NetworkView').then((m) => ({ default: m.NetworkView })));
const CpuView = lazy(() => import('./views/CpuView').then((m) => ({ default: m.CpuView })));
const StorageCleanerView = lazy(() => import('./views/StorageCleanerView').then((m) => ({ default: m.StorageCleanerView })));
const AutoPilotView = lazy(() => import('./views/AutoPilotView').then((m) => ({ default: m.AutoPilotView })));
const LanSyncView = lazy(() => import('./views/LanSyncView').then((m) => ({ default: m.LanSyncView })));
const SettingsView = lazy(() => import('./views/SettingsView').then((m) => ({ default: m.SettingsView })));
import { AuthModal, UserProfile } from './components/AuthModal';
import { VoltzityAuthService } from '@voltzity/ui';
import { EditProfileModal } from './components/EditProfileModal';
import { UserProfileMenu } from './components/UserProfileMenu';

/**
 * Main application window component for Voltzity Desktop.
 *
 * @returns Master desktop UI layout.
 */
export const App: React.FC = () => {
  /** Active view navigation key. */
  const [activeView, setActiveView] = useState<
    'storage' | 'memory' | 'battery' | 'network' | 'cpu' | 'apps' | 'autopilot' | 'sync' | 'settings'
  >('battery');
  /** State of sidebar collapse (false = expanded, true = collapsed). */
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  /** State of command palette modal. */
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  /** State of Pro subscription modal. */
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState<boolean>(false);
  /** State of edit profile modal. */
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState<boolean>(false);

  /** Authenticated user profile state or default guest user */
  const [user, setUser] = useState<UserProfile>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('voltzity_user_profile');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed) {
            const isDev = Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);
            if (!isDev) {
              parsed.role = 'free';
              parsed.baseRole = 'free';
              if (String(parsed.uid || '').startsWith('reserved_')) {
                return {
                  uid: 'guest_user',
                  username: 'guest',
                  name: 'Guest User',
                  email: 'guest@voltzity.local',
                  role: 'free',
                  baseRole: 'free',
                  provider: 'guest',
                  hasChangedUsername: false,
                };
              }
            } else if (parsed.username === 'admin' || parsed.email === 'admin@voltzity.com') {
              parsed.baseRole = 'admin';
            } else if (parsed.username === 'developer' || parsed.email === 'dev@voltzity.com') {
              parsed.baseRole = 'developer';
            } else if (!parsed.baseRole) {
              parsed.baseRole = parsed.role || 'free';
            }
            return parsed;
          }
        } catch {}
      }
    }
    return {
      uid: 'guest_user',
      username: 'guest',
      name: 'Guest User',
      email: 'guest@voltzity.local',
      role: 'free',
      baseRole: 'free',
      provider: 'guest',
      hasChangedUsername: false,
    };
  });

  /** State of authentication modal: never forced automatically on startup */
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  /** Active theme context. */
  const { setTheme, resolvedTheme } = useTheme();

  // Active role derived from user profile (defaults to 'free')
  const currentRole = user?.role || 'free';
  const isPro = currentRole === 'pro' || currentRole === 'developer' || currentRole === 'admin';

  /**
   * Opens the appropriate upgrade gate: Login modal for guest users,
   * or Subscription modal for signed-in free users.
   *
   * @returns void
   */
  const handleProUpgrade = (): void => {
    const isGuestUser = user?.provider === 'guest' || user?.uid === 'guest_user';
    if (isGuestUser) {
      setIsAuthModalOpen(true);
    } else {
      setIsSubscriptionModalOpen(true);
    }
  };

  // Listen for Cmd+K or Ctrl+K globally
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Listen for window backgrounding/blur to execute immediate memory trimming
  useEffect(() => {
    const handleBackground = async () => {
      if (document.visibilityState === 'hidden') {
        try {
          const { invoke } = await import('@tauri-apps/api/core');
          await invoke('trim_memory_cache');
        } catch {}
      }
    };
    document.addEventListener('visibilitychange', handleBackground);
    window.addEventListener('blur', handleBackground);
    return () => {
      document.removeEventListener('visibilitychange', handleBackground);
      window.removeEventListener('blur', handleBackground);
    };
  }, []);

  /** Whether the macOS window is currently in native fullscreen mode */
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | undefined;
    let unlistenNavigate: (() => void) | undefined;

    const checkFullscreenState = async () => {
      try {
        const win = getCurrentWindow();
        const fs = await win.isFullscreen();
        if (!cancelled) {
          setIsFullscreen(fs);
        }

        const unsub = await win.listen('tauri://resize', async () => {
          try {
            const currentFs = await win.isFullscreen();
            if (!cancelled) {
              setIsFullscreen(currentFs);
            }
          } catch {
            // Ignore transient window query errors during resize
          }
        });

        if (cancelled) {
          unsub();
        } else {
          unlisten = unsub;
        }
      } catch {
        // Fallback for non-tauri or browser context
      }
    };
    checkFullscreenState();

    import('@tauri-apps/api/event')
      .then(({ listen }) =>
        listen<string>('navigate_view', (event) => {
          if (event.payload && !cancelled) {
            setActiveView(event.payload as any);
          }
        })
      )
      .then((un) => {
        if (cancelled) {
          un();
        } else {
          unlistenNavigate = un;
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (unlisten) unlisten();
      if (unlistenNavigate) unlistenNavigate();
    };
  }, []);

  useEffect(() => {
    let unsubAuth: (() => void) | undefined;
    try {
      unsubAuth = new VoltzityAuthService().subscribeToAuthState((profile) => {
        if (profile) {
          const syncedUser: UserProfile = {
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
          };
          setUser(syncedUser);
          localStorage.setItem('voltzity_user_profile', JSON.stringify(syncedUser));
        } else {
          setUser((prev) => {
            if (prev?.uid?.startsWith('reserved_')) return prev;
            if (prev?.provider === 'guest') return prev;
            const guest: UserProfile = {
              uid: 'guest_user',
              username: 'guest',
              name: 'Guest User',
              email: 'guest@voltzity.local',
              role: 'free',
              baseRole: 'free',
              provider: 'guest',
              hasChangedUsername: false,
            };
            localStorage.setItem('voltzity_user_profile', JSON.stringify(guest));
            return guest;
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

  /** Updates user profile and synchronizes to local storage */
  const handleLogin = (newUser: UserProfile) => {
    setUser(newUser);
    if (typeof window !== 'undefined') {
      localStorage.setItem('voltzity_user_profile', JSON.stringify(newUser));
    }
    import('@tauri-apps/api/core')
      .then(({ invoke }) => {
        invoke('set_lan_account_email', { email: newUser.email }).catch(() => {});
      })
      .catch(() => {});
  };

  /** Signs out active user into free guest mode */
  const handleSignOut = () => {
    void new VoltzityAuthService().signOut().catch(() => {});
    setUser({
      uid: 'guest_user',
      username: 'guest',
      name: 'Guest User',
      email: 'guest@voltzity.local',
      role: 'free',
      baseRole: 'free',
      provider: 'guest',
      hasChangedUsername: false,
    });
    if (typeof window !== 'undefined') {
      localStorage.removeItem('voltzity_user_profile');
    }
  };

  /** Handles lifetime-once username modification */
  const handleUpdateUsername = (newUsername: string) => {
    if (!user) return;
    const updated: UserProfile = {
      ...user,
      username: newUsername,
      hasChangedUsername: true,
    };
    handleLogin(updated);
  };

  /** Handles comprehensive user profile update from EditProfileModal */
  const handleUpdateProfile = (updatedUser: UserProfile) => {
    handleLogin(updatedUser);
  };

  /** Changes role directly (for testing and demo switching) */
  const handleChangeRole = (newRole: 'free' | 'pro' | 'developer' | 'admin') => {
    if (user) {
      const masterBaseRole =
        user.baseRole ||
        (user.username === 'admin' || user.email === 'admin@voltzity.com'
          ? 'admin'
          : user.username === 'developer' || user.email === 'dev@voltzity.com'
          ? 'developer'
          : user.role);

      const updated: UserProfile = {
        ...user,
        role: newRole,
        baseRole: masterBaseRole,
      };
      handleLogin(updated);
    } else {
      handleLogin({
        uid: 'demo_user',
        username: 'demo_user',
        name: 'Demo User',
        email: 'demo@voltzity.com',
        role: newRole,
        baseRole: newRole,
        provider: 'guest',
      });
    }
  };

  /** Handles native macOS window dragging synchronously */
  const handleStartDragging = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (e.button === 0 && !target.closest('button, input, select, a, [role="button"], .no-drag')) {
      try {
        getCurrentWindow().startDragging();
      } catch {
        // Fallback to custom Rust IPC command
        import('@tauri-apps/api/core')
          .then(({ invoke }) => {
            invoke('start_window_drag').catch(() => {});
          })
          .catch(() => {});
      }
    }
  };

  /** Categorized navigation items (Battery first, ascending within each category) */
  const navSections = [
    {
      title: 'VITALS',
      items: [
        { id: 'battery', label: 'Battery', icon: <BatteryCharging className="w-4 h-4 shrink-0" /> },
        { id: 'cpu', label: 'CPU', icon: <Cpu className="w-4 h-4 shrink-0" /> },
        { id: 'memory', label: 'Memory', icon: <Gauge className="w-4 h-4 shrink-0" /> },
        { id: 'network', label: 'Network', icon: <Wifi className="w-4 h-4 shrink-0" /> },
      ],
    },
    {
      title: 'CLEANUP',
      items: [
        { id: 'apps', label: 'Apps', icon: <AppWindow className="w-4 h-4 shrink-0" /> },
        { id: 'storage', label: 'Storage', icon: <HardDrive className="w-4 h-4 shrink-0" /> },
      ],
    },
    {
      title: 'AUTOMATION',
      items: [
        { id: 'autopilot', label: 'Auto Pilot', icon: <Bot className="w-4 h-4 shrink-0" /> },
        { id: 'sync', label: 'Mobile Sync', icon: <Smartphone className="w-4 h-4 shrink-0" /> },
      ],
    },
    {
      title: 'SYSTEM',
      items: [
        { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
      ],
    },
  ];

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-100 dark:bg-[#070a10] text-slate-900 dark:text-slate-100 select-none">
      {/* 1. Full-Width Unified macOS Toolbar (50px Native Height, Equal Margins) */}
      <header
        data-tauri-drag-region
        onMouseDown={handleStartDragging}
        onWheel={(e) => e.preventDefault()}
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
        className="relative h-[50px] w-full flex items-center justify-between px-3.5 border-b border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#0c101c]/95 backdrop-blur-xl shrink-0 z-30 cursor-default overscroll-none touch-none select-none"
      >
        {/* Left: Traffic light clearance + Sidebar Toggle & App Title Branding */}
        <div className="flex items-center gap-2.5">
          {/* Traffic Light clearance zone: 64px when windowed, collapses when in native fullscreen */}
          {!isFullscreen && <div className="w-[64px] h-full shrink-0" />}

          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isSidebarCollapsed ? (
              <PanelLeft className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
            <VoltLogo size={20} withGlow={true} />
            <div className="flex items-baseline gap-1.5 leading-none">
              <span className="font-black text-xs tracking-tight text-slate-900 dark:text-white">
                VOLTZITY
              </span>
              <span className="text-[9px] text-slate-400 font-mono">v0.0.1</span>
            </div>
          </div>
        </div>

        {/* Center: Expansive Quick Action Search Field with Ellipsis */}
        <button
          onClick={() => setIsCommandPaletteOpen(true)}
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          className="h-7 hidden sm:flex sm:absolute sm:left-1/2 sm:-translate-x-1/2 items-center gap-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-slate-400 transition-colors shadow-sm w-64 md:w-80 justify-between cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate whitespace-nowrap text-left">Search actions...</span>
          </div>
          <kbd className="px-1.5 py-0.5 text-[9px] font-mono rounded bg-white dark:bg-white/10 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-transparent shrink-0">
            ⌘K
          </kbd>
        </button>

        {/* Right Controls: User Profile Menu */}
        <div className="flex items-center gap-3" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <UserProfileMenu
            user={user}
            onOpenSignIn={() => setIsAuthModalOpen(true)}
            onOpenEditProfile={() => setIsEditProfileModalOpen(true)}
            onSignOut={handleSignOut}
            onUpdateUsername={handleUpdateUsername}
          />
        </div>
      </header>

      {/* 2. Workspace Body: Collapsible Sidebar + Main Viewport */}
      <div className="flex-1 flex overflow-hidden min-h-0 relative">
        {/* Collapsible Navigation Sidebar */}
        <motion.aside
          animate={{ width: isSidebarCollapsed ? 68 : 240 }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
          className="h-full border-r border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#0a0e1a]/95 backdrop-blur-xl shrink-0 flex flex-col justify-between overflow-hidden z-20 pt-2"
        >
          {/* Navigation Section Items */}
          <div className="px-3 py-2 space-y-4 flex-1 overflow-y-auto no-scrollbar">
            {navSections.map((section) => (
              <div key={section.title} className="space-y-1">
                {!isSidebarCollapsed && (
                  <div className="px-3 text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase truncate">
                    {section.title}
                  </div>
                )}
                {section.items.map((item) => {
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        if (activeView !== item.id) {
                          setActiveView(item.id as any);
                        }
                      }}
                      title={isSidebarCollapsed ? item.label : undefined}
                      className={`w-full flex items-center ${
                        isSidebarCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2.5'
                      } rounded-xl text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white font-bold shadow-md dark:bg-volt-400 dark:text-obsidian-950 dark:shadow-volt'
                          : 'text-slate-700 hover:text-slate-950 hover:bg-slate-200/70 font-semibold dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/5'
                      }`}
                    >
                      {item.icon}
                      {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </motion.aside>

        {/* Main Content Viewport: Code-split lazy views */}
        <main className="flex-1 overflow-hidden p-4 md:p-6 bg-slate-100/70 dark:bg-[#070a10] flex flex-col min-h-0">
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-xs font-mono text-slate-400">
                Loading view...
              </div>
            }
          >
            {activeView === 'storage' && <StorageCleanerView />}
            {activeView === 'memory' && <MemoryView isActive={true} />}
            {activeView === 'cpu' && <CpuView isActive={true} />}
            {activeView === 'network' && <NetworkView isActive={true} />}
            {activeView === 'battery' && <BatteryView isActive={true} />}
            {activeView === 'apps' && <AppsView isActive={true} />}
            {activeView === 'autopilot' && (
              <AutoPilotView role={currentRole} onUpgrade={handleProUpgrade} />
            )}
            {activeView === 'sync' && (
              <div className="flex flex-col h-full min-h-0 overflow-y-auto smooth-scroll-container">
                <LanSyncView isPro={isPro} onUpgrade={handleProUpgrade} />
              </div>
            )}
            {activeView === 'settings' && (
              <div className="flex flex-col h-full min-h-0 overflow-y-auto smooth-scroll-container">
                <SettingsView
                  tier={isPro ? 'Pro' : 'Free'}
                  role={currentRole}
                  baseRole={
                    user?.baseRole ||
                    (user?.username === 'admin' || user?.email === 'admin@voltzity.com'
                      ? 'admin'
                      : user?.username === 'developer' || user?.email === 'dev@voltzity.com'
                      ? 'developer'
                      : currentRole)
                  }
                  isGuest={user?.provider === 'guest' || user?.uid === 'guest_user'}
                  onOpenSubscription={handleProUpgrade}
                  onChangeRole={
                    user?.provider === 'guest' ||
                    user?.uid === 'guest_user' ||
                    (user?.baseRole !== 'developer' && user?.baseRole !== 'admin')
                      ? undefined
                      : handleChangeRole
                  }
                />
              </div>
            )}
          </Suspense>
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        isPro={isPro}
        onUpgrade={handleProUpgrade}
        onNavigate={(view) => setActiveView(view as typeof activeView)}
        onToggleTheme={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
        onToggleDemoPro={
          user?.provider === 'guest' ||
          user?.uid === 'guest_user' ||
          (user?.baseRole !== 'developer' && user?.baseRole !== 'admin')
            ? undefined
            : () => handleChangeRole(isPro ? 'free' : 'pro')
        }
      />

      {/* Pro Subscription Modal ($0.99/mo or $9.99/yr) */}
      <SubscriptionModal
        isOpen={isSubscriptionModalOpen}
        onClose={() => setIsSubscriptionModalOpen(false)}
        onSubscribe={() => {
          const isGuestUser = user?.provider === 'guest' || user?.uid === 'guest_user';
          if (isGuestUser) {
            setIsSubscriptionModalOpen(false);
            setIsAuthModalOpen(true);
          } else {
            handleChangeRole('pro');
            setIsSubscriptionModalOpen(false);
          }
        }}
      />

      {/* Welcome & Sign-In Modal (Always dismissible to continue as free guest) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        canDismiss={true}
        onClose={() => setIsAuthModalOpen(false)}
        onLogin={(newUser) => {
          handleLogin(newUser);
          setIsAuthModalOpen(false);
        }}
      />

      {/* Edit Profile Modal (Name, Username, Email, Password) */}
      <EditProfileModal
        isOpen={isEditProfileModalOpen}
        user={user}
        onClose={() => setIsEditProfileModalOpen(false)}
        onSave={handleUpdateProfile}
      />
    </div>
  );
};

export default App;
