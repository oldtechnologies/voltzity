import React, { useState, useRef, useEffect } from 'react';
import { User, LogOut, ChevronDown, Edit2, Lock, AlertCircle, UserCog } from 'lucide-react';
import { UserProfile } from './AuthModal';
import { validateUsername } from '@voltzity/ui';

/**
 * Props for UserProfileMenu component.
 */
export interface UserProfileMenuProps {
  /** Currently authenticated user profile. */
  user: UserProfile | null;
  /** Callback to trigger sign-in modal. */
  onOpenSignIn: () => void;
  /** Callback to trigger edit profile modal. */
  onOpenEditProfile?: () => void;
  /** Callback to sign out. */
  onSignOut: () => void;
  /** Callback to perform the 1-time lifetime username update. */
  onUpdateUsername?: (newUsername: string) => void;
}

/**
 * Top-right User Profile Avatar and bio dropdown menu
 * with lifetime-once username modification and polished Light & Dark theme styling.
 *
 * @param props - User context and auth callbacks.
 * @returns Profile widget with dropdown menu.
 */
export const UserProfileMenu: React.FC<UserProfileMenuProps> = ({
  user,
  onOpenSignIn,
  onOpenEditProfile,
  onSignOut,
  onUpdateUsername,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setIsEditingUsername(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) {
    return (
      <button
        onClick={onOpenSignIn}
        className="h-8 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-volt-400 dark:hover:bg-volt-300 dark:text-obsidian-950 text-xs font-bold shadow-sm hover:opacity-95 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
      >
        <User className="w-3.5 h-3.5" />
        <span>Sign In</span>
      </button>
    );
  }

  const roleBadges: Record<string, string> = {
    free: 'bg-slate-100 text-slate-800 border border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:border-white/10',
    pro: 'bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold dark:bg-volt-400 dark:text-obsidian-950 dark:border-transparent dark:shadow-volt',
    developer: 'bg-purple-100 text-purple-800 border border-purple-300 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30 font-bold',
    admin: 'bg-rose-100 text-rose-800 border border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30 font-bold',
  };

  /** Handles the single lifetime username update with strict 4-7 char alphanumeric policy */
  const handleSaveUsername = () => {
    setUsernameError(null);
    const validation = validateUsername(newUsername);
    if (!validation.valid) {
      setUsernameError(validation.error || 'Username must be 4 to 7 alphanumeric characters.');
      return;
    }
    const cleaned = validation.sanitized;
    if (cleaned === user.username) {
      setIsEditingUsername(false);
      return;
    }
    if (onUpdateUsername) {
      onUpdateUsername(cleaned);
      setIsEditingUsername(false);
    }
  };

  /** Whether the active session is an unauthenticated guest user. */
  const isGuestUser: boolean = user.provider === 'guest' || user.uid === 'guest_user';

  return (
    <div className="relative select-none" ref={menuRef}>
      {/* Profile Avatar Pill Button with Adaptive Light & Dark Theme */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="h-8 flex items-center gap-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-[#121829] dark:hover:bg-[#182035] border border-slate-300 dark:border-white/15 dark:hover:border-volt-400/50 transition-all shadow-sm cursor-pointer"
      >
        <div className="w-5 h-5 rounded-md bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 text-[10px] font-black flex items-center justify-center shadow-sm shrink-0">
          {user.username ? user.username.charAt(0).toUpperCase() : user.name.charAt(0).toUpperCase()}
        </div>
        <div className="hidden sm:flex items-center text-left leading-none">
          <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[110px]">
            {user.username ? `@${user.username}` : user.name}
          </span>
        </div>
        <ChevronDown className="w-3 h-3 text-slate-500 dark:text-slate-300 shrink-0" />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#0c101c] border border-slate-200 dark:border-white/15 shadow-2xl p-4 z-50 text-xs text-slate-900 dark:text-slate-100">
          {/* User Bio Header */}
          <div className="pb-3 border-b border-slate-200 dark:border-white/10">
            <div className="flex items-center justify-between">
              <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                {user.name}
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${roleBadges[user.role]}`}>
                {user.role}
              </span>
            </div>
            <div className="text-slate-600 dark:text-slate-400 text-[11px] truncate mt-0.5">
              {user.email}
            </div>
          </div>

          {/* Username Section (Lifetime-Once Edit) */}
          <div className="py-3 border-b border-slate-200 dark:border-white/10">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Username
              </span>
              {!isGuestUser &&
                (user.hasChangedUsername ? (
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono">
                    <Lock className="w-3 h-3 text-slate-400" /> Permanent
                  </span>
                ) : (
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                    1 change remaining
                  </span>
                ))}
            </div>

            {isGuestUser ? (
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300 mb-0.5">
                  <Lock className="w-3 h-3 text-slate-400" /> Guest Mode
                </span>
                Sign in with an account to set a custom username.
              </div>
            ) : isEditingUsername ? (
              <div className="space-y-2 mt-2">
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">@</span>
                  <input
                    type="text"
                    maxLength={7}
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="4-7 chars"
                    className="w-full pl-6 pr-2 py-2 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-300 dark:border-white/20 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-volt-400 shadow-sm"
                    autoFocus
                  />
                </div>
                {usernameError && (
                  <div className="text-[10px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{usernameError}</span>
                  </div>
                )}
                <div className="text-[10px] text-slate-600 dark:text-slate-400 leading-tight">
                  ⚠️ Note: 4 to 7 alphanumeric characters. Username can be changed <strong>only once in your lifetime</strong>.
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleSaveUsername}
                    className="flex-1 py-1.5 rounded-lg bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold text-[11px] cursor-pointer shadow-sm"
                  >
                    Confirm Change
                  </button>
                  <button
                    onClick={() => {
                      setIsEditingUsername(false);
                      setUsernameError(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-300 text-[11px] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 mt-1">
                <span className="font-mono font-bold text-slate-900 dark:text-slate-200">
                  @{user.username || 'user'}
                </span>
                {!user.hasChangedUsername ? (
                  <button
                    onClick={() => {
                      setNewUsername(user.username || '');
                      setIsEditingUsername(true);
                    }}
                    className="p-1 rounded text-emerald-700 dark:text-volt-400 hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Change</span>
                  </button>
                ) : (
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">Locked</span>
                )}
              </div>
            )}
          </div>

          {/* Account Actions */}
          <div className="pt-2 space-y-1">
            {isGuestUser ? (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenSignIn();
                }}
                className="w-full flex items-center justify-center gap-2 p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-volt-400 dark:hover:bg-volt-300 dark:text-obsidian-950 transition-colors cursor-pointer font-bold shadow-sm"
              >
                <User className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            ) : (
              <>
                {onOpenEditProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onOpenEditProfile();
                    }}
                    className="w-full flex items-center gap-2 p-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/5 transition-colors text-left cursor-pointer font-bold"
                  >
                    <UserCog className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400" />
                    <span>Edit Profile</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    setIsOpen(false);
                  }}
                  className="w-full flex items-center gap-2 p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors text-left cursor-pointer font-bold"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
