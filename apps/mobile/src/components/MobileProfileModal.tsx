import React, { useState, useEffect } from 'react';
import {
  FirebaseAuthService,
  GlassButton,
  validateUsername,
  formatDeviceIdentifier,
  type OAuthProviderName,
} from '@voltzity/ui';
import {
  User,
  X,
  Lock,
  AlertCircle,
  LogOut,
  CheckCircle2,
  Edit2,
  Smartphone,
  LogIn,
  Link2,
} from 'lucide-react';

/**
 * Mobile user profile model contract.
 */
export interface MobileUserProfile {
  /** Unique user identifier */
  uid: string;
  /** Unique handle/username */
  username: string;
  /** Display name */
  name: string;
  /** Primary contact email address */
  email: string;
  /** Active role entitlement tier */
  role: 'free' | 'pro' | 'developer' | 'admin';
  /** Original permanent base role */
  baseRole: 'free' | 'pro' | 'developer' | 'admin';
  /** Authentication provider ('password' | 'guest') */
  provider?: 'password' | 'google' | 'facebook' | 'guest';
  /** Linked authentication providers */
  linkedProviders?: ('password' | 'google' | 'facebook' | 'email')[];
  /** Whether the user has already executed their 1-time lifetime username change */
  hasChangedUsername?: boolean;
}

/**
 * Props for MobileProfileModal component.
 */
export interface MobileProfileModalProps {
  /** Whether the modal sheet is visible */
  isOpen: boolean;
  /** Active mobile user profile */
  user: MobileUserProfile;
  /** Modal close request handler */
  onClose: () => void;
  /** Callback to trigger Sign-In modal for guest users */
  onOpenSignIn: () => void;
  /** Callback to perform 1-time lifetime username change */
  onUpdateUsername: (newUsername: string) => void;
  /** Sign-out callback */
  onSignOut: () => void;
  /** Optional device name update handler */
  onUpdateDeviceName?: (compositeDeviceName: string) => void;
  /** Optional callback when profile name or linked providers are updated */
  onUpdateProfile?: (updated: MobileUserProfile) => void;
}

/**
 * Mobile Profile & Identity Modal Sheet.
 * Displays user bio, lifetime username editing (locked in Guest mode),
 * device naming with 7-character alphanumeric suffix hash, and sign in/out controls.
 *
 * @param props - Modal configuration properties.
 * @returns Mobile Profile modal overlay.
 */
export const MobileProfileModal: React.FC<MobileProfileModalProps> = ({
  isOpen,
  user,
  onClose,
  onOpenSignIn,
  onUpdateUsername,
  onSignOut,
  onUpdateDeviceName,
  onUpdateProfile,
}) => {
  /** Username edit mode toggle */
  const [isEditingUsername, setIsEditingUsername] = useState<boolean>(false);
  /** Draft username string */
  const [newUsername, setNewUsername] = useState<string>('');
  /** Validation error message for username change */
  const [usernameError, setUsernameError] = useState<string | null>(null);

  /** Device naming edit mode toggle */
  const [isEditingDeviceName, setIsEditingDeviceName] = useState<boolean>(false);
  /** Raw user device name input (up to 7 alphanumeric characters) */
  const [rawDeviceInput, setRawDeviceInput] = useState<string>('PIXEL8');
  /** Permanent 7-character system hash */
  const [deviceHash, setDeviceHash] = useState<string>('9K2F7AC');
  /** Composite formatted device name */
  const [compositeDeviceName, setCompositeDeviceName] = useState<string>('PIXEL8-9K2F7AC');

  /** Feedback toast message */
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  /** Display name editing state */
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [draftName, setDraftName] = useState<string>(user.name || '');
  const [isLinking, setIsLinking] = useState<boolean>(false);

  // Initialize stored device name and hash from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('voltzity_device_name');
        if (stored && stored.includes('-')) {
          const parts: string[] = stored.split('-');
          setRawDeviceInput(parts[0]);
          setDeviceHash(parts[1]);
          setCompositeDeviceName(stored);
        } else {
          const formatted: string = formatDeviceIdentifier('PIXEL8');
          setCompositeDeviceName(formatted);
          const parts: string[] = formatted.split('-');
          setRawDeviceInput(parts[0]);
          setDeviceHash(parts[1]);
          localStorage.setItem('voltzity_device_name', formatted);
        }
      } catch {
        // Fallback
      }
    }
  }, []);

  if (!isOpen) return null;

  /** Visual badge styling mappings for account tiers */
  const roleBadges: Record<string, string> = {
    free: 'bg-slate-200 text-slate-800 dark:bg-white/10 dark:text-slate-300 border border-slate-300 dark:border-white/10',
    pro: 'bg-emerald-100 text-emerald-800 dark:bg-volt-400 dark:text-obsidian-950 font-bold border border-emerald-300 dark:border-transparent',
    developer: 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300 font-bold border border-purple-300 dark:border-purple-500/30',
    admin: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 font-bold border border-rose-300 dark:border-rose-500/30',
  };

  /** Saves username after strict 4-7 alphanumeric validation */
  const handleSaveUsername = (): void => {
    setUsernameError(null);
    const validation = validateUsername(newUsername);
    if (!validation.valid) {
      setUsernameError(validation.error || 'Username must be 4 to 7 alphanumeric characters.');
      return;
    }
    const cleaned: string = validation.sanitized;
    if (cleaned === user.username) {
      setIsEditingUsername(false);
      return;
    }
    onUpdateUsername(cleaned);
    setIsEditingUsername(false);
    setFeedbackNotice(`Username updated to @${cleaned}`);
    setTimeout(() => setFeedbackNotice(null), 3000);
  };

  /** Saves custom device name with 7-character suffix hash */
  const handleSaveDeviceName = (): void => {
    const formatted: string = formatDeviceIdentifier(rawDeviceInput, deviceHash);
    setCompositeDeviceName(formatted);
    const parts: string[] = formatted.split('-');
    setRawDeviceInput(parts[0]);
    setDeviceHash(parts[1]);
    try {
      localStorage.setItem('voltzity_device_name', formatted);
    } catch {}
    if (onUpdateDeviceName) {
      onUpdateDeviceName(formatted);
    }
    setIsEditingDeviceName(false);
    setFeedbackNotice(`Device name set to: ${formatted}`);
    setTimeout(() => setFeedbackNotice(null), 3000);
  };

  const isGuest: boolean = user.provider === 'guest';
  const isFirebaseUser: boolean = !isGuest && !user.uid.startsWith('reserved_');
  const activeProviders = new Set<'password' | 'google' | 'facebook' | 'email'>(
    user.linkedProviders && user.linkedProviders.length > 0
      ? user.linkedProviders
      : user.provider && user.provider !== 'guest'
        ? [user.provider]
        : []
  );

  const handleSaveName = async (): Promise<void> => {
    const clean = draftName.trim();
    if (!clean) return;
    if (isFirebaseUser) {
      await new FirebaseAuthService().updateProfileDetails(user.uid, { name: clean });
    }
    onUpdateProfile?.({ ...user, name: clean });
    setIsEditingName(false);
    setFeedbackNotice('Display name updated.');
    setTimeout(() => setFeedbackNotice(null), 3000);
  };

  const handleLinkProvider = async (provider: OAuthProviderName): Promise<void> => {
    if (!isFirebaseUser || isLinking) return;
    setIsLinking(true);
    try {
      const synced = await new FirebaseAuthService().linkProvider(provider);
      onUpdateProfile?.({
        ...user,
        linkedProviders: synced.linkedProviders ?? Array.from(new Set([...activeProviders, provider])),
      });
      setFeedbackNotice(`Linked ${provider === 'google' ? 'Google' : 'Facebook'} sign-in.`);
      setTimeout(() => setFeedbackNotice(null), 3000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Failed to link ${provider}.`;
      setUsernameError(msg.replace(/^Firebase:\s*/i, ''));
    } finally {
      setIsLinking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in select-none">
      <div className="w-full max-w-md bg-white dark:bg-[#0c101c] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/15 shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-emerald-600 dark:text-volt-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Account Profile</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert */}
        {feedbackNotice && (
          <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-volt-400 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackNotice}</span>
          </div>
        )}

        {/* User Identity Card */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/90 dark:border-white/10 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-black text-lg flex items-center justify-center shadow-md shrink-0">
            {user.username ? user.username.charAt(0).toUpperCase() : user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              {isEditingName ? (
                <div className="flex items-center gap-1.5 flex-1">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="flex-1 px-2 py-1 rounded-lg bg-white dark:bg-black/40 border border-slate-300 dark:border-white/20 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleSaveName}
                    className="px-2 py-1 rounded-lg bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 text-[10px] font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                    {user.name}
                  </span>
                  {!isGuest && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(user.name || '');
                        setIsEditingName(true);
                      }}
                      className="p-0.5 text-slate-400 hover:text-emerald-600 dark:hover:text-volt-400 cursor-pointer"
                      title="Edit display name"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase shrink-0 ${roleBadges[user.role]}`}>
                {user.role}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {isGuest ? 'Guest User (Free Mode)' : user.email}
            </div>
          </div>
        </div>

        {/* Device Naming Section (<NAME>-<7-CHAR-HASH>) */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/90 dark:border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400" />
              Device Identity
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              7-char name + 7-char hash
            </span>
          </div>

          {isEditingDeviceName ? (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={7}
                  value={rawDeviceInput}
                  onChange={(e) => setRawDeviceInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="NAME (1-7)"
                  className="w-1/2 px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-slate-300 dark:border-white/20 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-volt-400 uppercase"
                  autoFocus
                />
                <span className="text-slate-400 font-bold">-</span>
                <div className="w-1/2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs font-mono font-bold text-slate-500 dark:text-slate-400 text-center select-none">
                  {deviceHash}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSaveDeviceName}
                  className="flex-1 py-1.5 rounded-xl bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold text-xs cursor-pointer shadow-sm"
                >
                  Save Device Name
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingDeviceName(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between pt-0.5">
              <span className="font-mono text-xs font-bold text-emerald-600 dark:text-volt-400">
                {compositeDeviceName}
              </span>
              <button
                type="button"
                onClick={() => setIsEditingDeviceName(true)}
                className="p-1 text-slate-400 hover:text-emerald-600 dark:hover:text-volt-400 transition-colors cursor-pointer"
                title="Edit device name"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Username Handle Section (Strict 4-7 Alphanumeric; Locked in Guest Mode) */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/90 dark:border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Username Handle
            </span>
            {isGuest ? (
              <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono">
                <Lock className="w-3 h-3 text-slate-400" /> Guest Mode
              </span>
            ) : user.hasChangedUsername ? (
              <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono">
                <Lock className="w-3 h-3 text-slate-400" /> Permanent
              </span>
            ) : (
              <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                1 change remaining
              </span>
            )}
          </div>

          {isGuest ? (
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                Username modification is locked for guests.
              </span>
              Sign in with an account to customize your handle.
            </div>
          ) : isEditingUsername ? (
            <div className="space-y-2 pt-1">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">@</span>
                <input
                  type="text"
                  maxLength={7}
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="4-7 chars"
                  className="w-full pl-7 pr-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-slate-300 dark:border-white/20 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-volt-400"
                  autoFocus
                />
              </div>
              {usernameError && (
                <div className="text-[10px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{usernameError}</span>
                </div>
              )}
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                Note: 4 to 7 alphanumeric characters (no symbols). Can be changed once in lifetime.
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSaveUsername}
                  className="flex-1 py-1.5 rounded-xl bg-slate-900 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold text-xs cursor-pointer shadow-sm"
                >
                  Save Handle
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingUsername(false);
                    setUsernameError(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between pt-0.5">
              <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                @{user.username || 'admin'}
              </span>
              {!user.hasChangedUsername && (
                <button
                  type="button"
                  onClick={() => {
                    setNewUsername(user.username || '');
                    setIsEditingUsername(true);
                  }}
                  className="p-1 text-slate-400 hover:text-emerald-600 dark:hover:text-volt-400 transition-colors cursor-pointer"
                  title="Edit username once"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sign-In Options Section */}
        {isFirebaseUser && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/90 dark:border-white/10 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <Link2 className="w-3.5 h-3.5 text-emerald-600 dark:text-volt-400" />
              <span>Sign-In Options</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['google', 'facebook'] as const).map((prov) => {
                const linked = activeProviders.has(prov);
                return (
                  <button
                    key={prov}
                    type="button"
                    disabled={linked || isLinking}
                    onClick={() => handleLinkProvider(prov)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                      linked
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-volt-400 cursor-default'
                        : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 cursor-pointer'
                    }`}
                  >
                    {prov === 'google' ? 'Google' : 'Facebook'}: {linked ? 'Connected' : 'Link'}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-2 flex items-center justify-between gap-3">
          {isGuest ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSignIn();
              }}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-xs font-bold transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-bold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          )}

          <GlassButton
            size="sm"
            variant="secondary"
            onClick={onClose}
            className="cursor-pointer text-xs"
          >
            Close
          </GlassButton>
        </div>
      </div>
    </div>
  );
};
