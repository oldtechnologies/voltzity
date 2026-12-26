import React, { useState, useEffect, useRef } from 'react';
import { X, User, Mail, Lock, Check, AlertCircle, Link2 } from 'lucide-react';
import {
  FirebaseAuthService,
  GlassButton,
  isReservedUsername,
  validateUsername,
  type OAuthProviderName,
} from '@voltzity/ui';
import { UserProfile } from './AuthModal';

/**
 * Props for EditProfileModal.
 */
export interface EditProfileModalProps {
  /** Whether the modal is currently open. */
  isOpen: boolean;
  /** Currently authenticated user. */
  user: UserProfile | null;
  /** Callback to close modal. */
  onClose: () => void;
  /** Callback when user saves updated profile details. */
  onSave: (updatedUser: UserProfile) => void;
}

/**
 * Modal dialog for editing user profile information: name, username, email, and password.
 */
export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  user,
  onClose,
  onSave,
}) => {
  /** Editable user display name state. */
  const [name, setName] = useState('');
  /** Editable user handle/username state. */
  const [username, setUsername] = useState('');
  /** Editable user email address state. */
  const [email, setEmail] = useState('');
  /** Optional new password value state. */
  const [newPassword, setNewPassword] = useState('');
  /** Password confirmation value state. */
  const [confirmPassword, setConfirmPassword] = useState('');
  /** Error message displayed upon validation failure. */
  const [error, setError] = useState<string | null>(null);
  /** Feedback flag indicating successful update. */
  const [isSaved, setIsSaved] = useState(false);
  /** Saving / linking in-flight flag. */
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setUsername(user.username || '');
      setEmail(user.email || '');
      setNewPassword('');
      setConfirmPassword('');
      setError(null);
      setIsSaved(false);
    }
  }, [user, isOpen]);

  /** Timer ref for delayed save modal dismissal cleanup. */
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  if (!isOpen || !user) return null;

  /**
   * Validates profile fields against Voltzity policy and saves changes.
   *
   * @param e - Form submission event.
   */
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('Name cannot be empty.');
      return;
    }

    const usernameCheck = validateUsername(username);
    if (!usernameCheck.valid) {
      setError(usernameCheck.error || 'Username must be 4 to 7 alphanumeric characters.');
      return;
    }

    const wantsUsernameChange = usernameCheck.sanitized !== user.username;
    if (wantsUsernameChange && user.hasChangedUsername) {
      setError('Username can only be changed once in a lifetime.');
      return;
    }

    if (wantsUsernameChange && isReservedUsername(usernameCheck.sanitized)) {
      setError('This username is reserved and unavailable.');
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    if (newPassword && newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const isFirebaseUser = user.provider !== 'guest' && !user.uid.startsWith('reserved_');
    setIsBusy(true);
    try {
      let nextHasChangedUsername = Boolean(user.hasChangedUsername) || wantsUsernameChange;
      if (isFirebaseUser) {
        const authService = new FirebaseAuthService();
        const synced = await authService.updateProfileDetails(user.uid, {
          name: trimmedName,
          username: wantsUsernameChange ? usernameCheck.sanitized : undefined,
        });
        if (newPassword) {
          await authService.updateUserPassword(newPassword);
        }
        nextHasChangedUsername = Boolean(synced.hasChangedUsername);
      }

      const updated: UserProfile = {
        ...user,
        name: trimmedName,
        username: usernameCheck.sanitized,
        email: trimmedEmail,
        hasChangedUsername: nextHasChangedUsername,
      };

      onSave(updated);
      setIsSaved(true);
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        setIsSaved(false);
        onClose();
      }, 600);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile.';
      setError(msg.replace(/^Firebase:\s*/i, ''));
    } finally {
      setIsBusy(false);
    }
  };

  const handleLinkProvider = async (provider: OAuthProviderName) => {
    if (isBusy || user.provider === 'guest' || user.uid.startsWith('reserved_')) return;
    setError(null);
    setIsBusy(true);
    try {
      const synced = await new FirebaseAuthService().linkProvider(provider);
      onSave({
        ...user,
        linkedProviders: synced.linkedProviders ?? Array.from(new Set([...(user.linkedProviders ?? [user.provider]), provider])),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Failed to link ${provider}.`;
      setError(msg.replace(/^Firebase:\s*/i, ''));
    } finally {
      setIsBusy(false);
    }
  };

  const activeProviders = new Set(
    user.linkedProviders && user.linkedProviders.length > 0
      ? user.linkedProviders
      : user.provider !== 'guest'
        ? [user.provider]
        : []
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in select-none">
      <div className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-[#0c101c] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:bg-volt-400/10 dark:text-volt-400">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Edit Profile</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Update account credentials and details</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isSaved && (
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-volt-400 text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>Profile updated successfully!</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          {/* Full Name */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Display Name</label>
            <div className="relative">
              <User className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:focus:ring-volt-400"
              />
            </div>
          </div>

          {/* Username */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-bold text-slate-700 dark:text-slate-300">Username</label>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {user.hasChangedUsername ? 'Permanent (locked)' : '1 lifetime edit remaining'}
              </span>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">@</span>
              <input
                type="text"
                maxLength={7}
                disabled={Boolean(user.hasChangedUsername)}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:focus:ring-volt-400 disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          {/* Linked Sign-In Options */}
          {user.provider !== 'guest' && !user.uid.startsWith('reserved_') && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                <Link2 className="w-3.5 h-3.5" />
                <span>Sign-In Options</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(['google', 'facebook'] as const).map((prov) => {
                  const linked = activeProviders.has(prov);
                  return (
                    <button
                      key={prov}
                      type="button"
                      disabled={linked || isBusy}
                      onClick={() => handleLinkProvider(prov)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                        linked
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-volt-400 cursor-default'
                          : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer'
                      }`}
                    >
                      {prov === 'google' ? 'Google' : 'Facebook'}: {linked ? 'Connected' : 'Link'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Email */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:focus:ring-volt-400"
              />
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              New Password <span className="font-normal text-slate-400">(leave blank to keep current)</span>
            </label>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:focus:ring-volt-400"
              />
            </div>
          </div>

          {/* Confirm Password */}
          {newPassword && (
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Confirm Password</label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:focus:ring-volt-400"
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <GlassButton
              variant="volt"
              size="sm"
              className="w-32 h-9 justify-center font-bold cursor-pointer"
            >
              Save Changes
            </GlassButton>
          </div>
        </form>
      </div>
    </div>
  );
};
