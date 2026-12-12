import React, { useState } from 'react';
import { X, User, Lock, ArrowRight, AlertCircle } from 'lucide-react';
import { VoltLogo, authenticateReservedAccount, isReservedUsername, validateUsername } from '@voltzity/ui';
import { MobileUserProfile } from './MobileProfileModal';

/**
 * Props for the MobileAuthModal component.
 */
export interface MobileAuthModalProps {
  /** Whether the modal is currently visible */
  isOpen: boolean;
  /** Modal close request handler */
  onClose: () => void;
  /** Callback triggered when user signs in or registers */
  onLogin: (user: MobileUserProfile) => void;
}

/**
 * Mobile Authentication Modal Sheet.
 * Provides clean credential authentication and registration matching desktop design 1:1,
 * strictly guarding reserved accounts from public exposure or unauthorized access.
 *
 * @param props - Component configuration properties.
 * @returns Mobile authentication modal element.
 */
export const MobileAuthModal: React.FC<MobileAuthModalProps> = ({
  isOpen,
  onClose,
  onLogin,
}) => {
  /** Candidate username input value */
  const [usernameInput, setUsernameInput] = useState<string>('');
  /** Candidate password input value */
  const [passwordInput, setPasswordInput] = useState<string>('');
  /** Toggle between Sign In and Sign Up */
  const [isSignUp, setIsSignUp] = useState<boolean>(false);
  /** Validation or authentication error message */
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  /**
   * Handles credential submission and validation against reserved and custom policies.
   *
   * @param e - Form submit event.
   * @returns void
   */
  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    setErrorMsg(null);

    const identifier: string = usernameInput.trim();
    const pass: string = passwordInput.trim();

    if (!identifier || !pass) {
      setErrorMsg('Please enter both your username and password.');
      return;
    }

    const lowerId: string = identifier.toLowerCase();

    // 1. Sign-Up vs Sign-In handling for reserved accounts
    if (isSignUp) {
      if (isReservedUsername(lowerId)) {
        setErrorMsg('This username is unavailable. Please choose another.');
        return;
      }
    } else {
      if (isReservedUsername(lowerId)) {
        const reserved = authenticateReservedAccount(lowerId, pass);
        if (!reserved) {
          setErrorMsg('Invalid username or password.');
          return;
        }
        onLogin({
          uid: `reserved_${reserved.username}`,
          username: reserved.username,
          name: reserved.name,
          email: reserved.email,
          role: reserved.role,
          baseRole: reserved.role,
          provider: 'password',
          hasChangedUsername: true,
        });
        onClose();
        return;
      }
    }

    // 2. Strict 4-7 Alphanumeric Username Policy Validation
    const validation = validateUsername(identifier);
    if (!validation.valid) {
      setErrorMsg(validation.error || 'Username must be 4 to 7 alphanumeric characters.');
      return;
    }

    const cleanUser: string = validation.sanitized;
    const displayName: string = cleanUser.charAt(0).toUpperCase() + cleanUser.slice(1);

    onLogin({
      uid: `usr_${Date.now()}`,
      username: cleanUser,
      name: displayName,
      email: `${cleanUser}@voltzity.com`,
      role: 'free',
      baseRole: 'free',
      provider: 'password',
      hasChangedUsername: false,
    });
    onClose();
  };

  /**
   * Handles social provider authentication.
   *
   * @param provider - 'google' | 'facebook'
   * @returns void
   */
  const handleSocialLogin = (provider: 'google' | 'facebook'): void => {
    const isGoogle: boolean = provider === 'google';
    onLogin({
      uid: `${provider}_${Date.now()}`,
      username: isGoogle ? 'google_user' : 'facebook_user',
      name: isGoogle ? 'Google User' : 'Facebook User',
      email: isGoogle ? 'user@gmail.com' : 'user@facebook.com',
      role: 'free',
      baseRole: 'free',
      provider,
      hasChangedUsername: false,
    });
    onClose();
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in select-none"
    >
      <div className="relative w-full max-w-sm bg-white dark:bg-[#0c101c] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/15 shadow-2xl p-6 md:p-8 space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-20 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <VoltLogo size={46} withGlow={true} />
          <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white mt-3">
            {isSignUp ? 'Create Voltzity Account' : 'Sign In to Voltzity'}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-[270px] leading-relaxed">
            Access system optimization, storage cleaners, and remote controls.
          </p>
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Username or Email
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                maxLength={7}
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="username"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-volt-400 focus:bg-white dark:focus:bg-white/10 transition-all shadow-sm"
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-volt-400 focus:bg-white dark:focus:bg-white/10 transition-all shadow-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-2 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-volt-400 dark:hover:bg-volt-300 dark:text-obsidian-950 text-xs font-bold transition-all shadow-md dark:shadow-volt flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{isSignUp ? 'Create Account' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Minimalist Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px bg-slate-200 dark:bg-white/10 flex-1" />
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2">
            or sign in with
          </span>
          <div className="h-px bg-slate-200 dark:bg-white/10 flex-1" />
        </div>

        {/* Compact Icon-Only Social Buttons */}
        <div className="flex items-center justify-center gap-3">
          {/* Google Icon Button */}
          <button
            type="button"
            onClick={() => handleSocialLogin('google')}
            title="Sign in with Google"
            className="w-12 h-12 rounded-2xl border border-slate-200 dark:border-white/15 bg-white hover:bg-slate-50 dark:bg-white/5 dark:hover:bg-white/10 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          </button>

          {/* Facebook Icon Button */}
          <button
            type="button"
            onClick={() => handleSocialLogin('facebook')}
            title="Sign in with Facebook"
            className="w-12 h-12 rounded-2xl border border-slate-200 dark:border-white/15 bg-white hover:bg-slate-50 dark:bg-white/5 dark:hover:bg-white/10 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
          >
            <svg className="w-5 h-5 text-[#1877F2]" fill="currentColor" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
          </button>
        </div>

        {/* Clean Footer Switcher */}
        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10 text-center pb-2">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setErrorMsg(null);
            }}
            className="text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
          >
            {isSignUp ? (
              <span>
                Already have an account?{' '}
                <strong className="text-slate-900 dark:text-volt-400 font-bold underline ml-1">
                  Sign In
                </strong>
              </span>
            ) : (
              <span>
                Don't have an account?{' '}
                <strong className="text-slate-900 dark:text-volt-400 font-bold underline ml-1">
                  Sign Up
                </strong>
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
