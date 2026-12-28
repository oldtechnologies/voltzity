import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Lock, Mail, ArrowRight, AlertCircle } from 'lucide-react';
import {
  VoltLogo,
  authenticateReservedAccount,
  isReservedUsername,
  validateUsername,
  validateSignUpFields,
  VoltzityAuthService,
} from '@voltzity/ui';

/**
 * User account model with entitlement role and lifetime username change flag.
 */
export interface UserProfile {
  /** Unique user identifier. */
  uid: string;
  /** Unique username chosen by or assigned to the user. */
  username: string;
  /** Full display name. */
  name: string;
  /** User email address. */
  email: string;
  /** Entitlement role for gating features. */
  role: 'free' | 'pro' | 'developer' | 'admin';
  /** Base authenticated role (persists during sandbox simulation). */
  baseRole?: 'free' | 'pro' | 'developer' | 'admin';
  /** Provider used to authenticate. */
  provider: 'password' | 'google' | 'facebook' | 'guest';
  /** Linked authentication providers for this account. */
  linkedProviders?: ('password' | 'google' | 'facebook' | 'email')[];
  /** Whether the user has already utilized their 1-time lifetime username change. */
  hasChangedUsername?: boolean;
}

/**
 * Props for the AuthModal component.
 */
export interface AuthModalProps {
  /** Whether the modal is currently visible. */
  isOpen: boolean;
  /** Whether dismissal is allowed (false if user must sign in). */
  canDismiss?: boolean;
  /** Callback triggered when user dismisses modal. */
  onClose: () => void;
  /** Callback triggered when user successfully authenticates. */
  onLogin: (user: UserProfile) => void;
}

/**
 * High-fidelity, theme-adaptive Sign-In Modal supporting crisp Light & Dark modes.
 *
 * @param props - Component configuration.
 * @returns Animated authentication modal.
 */
export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  canDismiss = true,
  onClose,
  onLogin,
}) => {
  const [fullNameInput, setFullNameInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingOtpUser, setPendingOtpUser] = useState<UserProfile | null>(null);
  const [otpInput, setOtpInput] = useState('');

  useEffect(() => {
    if (!isOpen || !canDismiss) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, canDismiss, onClose]);

  if (!isOpen) return null;

  /**
   * Handles Email/Username + Password Sign-Up or Sign-In via Cloudflare Worker API.
   *
   * @param e - Form submit event.
   */
    const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);

    if (isSignUp) {
      const check = validateSignUpFields({
        fullName: fullNameInput,
        username: usernameInput,
        email: emailInput,
        password: passwordInput,
        confirmPassword: confirmPasswordInput,
      });
      if (!check.valid) {
        setErrorMsg(check.error || 'Please check your sign-up details.');
        return;
      }

      setIsSubmitting(true);
      try {
        const authService = new VoltzityAuthService();
        const cleanEmail = emailInput.trim();
        const cleanName = fullNameInput.trim();
        const cleanUser = usernameInput.trim().toLowerCase();
        const profile = await authService.signUpWithEmail(cleanEmail, passwordInput, cleanName, cleanUser);

        const userProfile: UserProfile = {
          uid: profile.uid,
          username: profile.username,
          name: profile.name,
          email: profile.email,
          role: profile.role,
          baseRole: profile.role,
          provider: 'password',
          linkedProviders: profile.linkedProviders ?? ['password'],
          hasChangedUsername: Boolean(profile.hasChangedUsername),
        };
        setPendingOtpUser(userProfile);
        setOtpInput('');
        setNoticeMsg(
          profile.otpWarning ||
            `We sent a 6-digit verification code to ${profile.email} from noreply@voltzity.com.`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Sign-up failed.';
        setErrorMsg(msg);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const identifier = usernameInput.trim();
    const pass = passwordInput.trim();

    if (!identifier || !pass) {
      setErrorMsg('Please enter both your email/username and password.');
      return;
    }

    const lowerId = identifier.toLowerCase();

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

    // Email or username sign-in via Cloudflare Worker API (no OTP on login)
    const loginIdentifier = identifier.includes('@')
      ? identifier
      : (() => {
          const validation = validateUsername(identifier);
          if (!validation.valid) {
            setErrorMsg(validation.error || 'Enter a valid email or 4-7 alphanumeric username.');
            return null;
          }
          return validation.sanitized;
        })();
    if (!loginIdentifier) return;

    setIsSubmitting(true);
    try {
      const authService = new VoltzityAuthService();
      const profile = await authService.signInWithEmail(loginIdentifier, pass);

      onLogin({
        uid: profile.uid,
        username: profile.username,
        name: profile.name,
        email: profile.email,
        role: profile.role,
        baseRole: profile.role,
        provider: 'password',
        linkedProviders: profile.linkedProviders ?? ['password'],
        hasChangedUsername: Boolean(profile.hasChangedUsername),
      });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingOtpUser || isSubmitting) return;
    setErrorMsg(null);
    setNoticeMsg(null);
    setIsSubmitting(true);
    try {
      const authService = new VoltzityAuthService();
      const verified = await authService.verifyEmailOtp(otpInput, pendingOtpUser.email);
      onLogin({
        ...pendingOtpUser,
        name: verified.name,
        username: verified.username,
        role: verified.role,
        baseRole: verified.role,
      });
      setPendingOtpUser(null);
      setOtpInput('');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setNoticeMsg(null);
    setIsSubmitting(true);
    try {
      const authService = new VoltzityAuthService();
      await authService.resendEmailOtp(pendingOtpUser?.email);
      setNoticeMsg('A new 6-digit code has been sent to your email.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not resend code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Handles Google or Facebook OAuth sign-in/sign-up (skips OTP verification).
   */
  const handleOAuthLogin = async (provider: 'google' | 'facebook') => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const authService = new VoltzityAuthService();
      const profile =
        provider === 'google'
          ? await authService.signInWithGoogle()
          : await authService.signInWithFacebook();
      onLogin({
        uid: profile.uid,
        username: profile.username,
        name: profile.name,
        email: profile.email,
        role: profile.role,
        baseRole: profile.role,
        provider,
        linkedProviders: profile.linkedProviders ?? [provider],
        hasChangedUsername: Boolean(profile.hasChangedUsername),
      });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : `${provider} Sign-In failed.`;
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        {/* Backdrop overlay (adaptive light/dark) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={canDismiss ? onClose : undefined}
          className="absolute inset-0 bg-slate-900/50 dark:bg-black/75 backdrop-blur-md"
        />

        {/* Modal Window Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-[#0c101c] border border-slate-200 dark:border-white/10 p-6 md:p-8 shadow-2xl z-10 text-slate-900 dark:text-white"
        >
          {/* Close button (only shown if dismissible) */}
          {canDismiss && (
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="absolute top-4 right-4 z-20 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Brand Header */}
          <div className="flex flex-col items-center text-center">
            <VoltLogo size={46} withGlow={true} />
            <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white mt-3">
              {pendingOtpUser
                ? 'Verify Your Email'
                : isSignUp
                  ? 'Create Voltzity Account'
                  : 'Sign In to Voltzity'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-[270px] leading-relaxed">
              {pendingOtpUser
                ? `Enter the 6-digit code sent to ${pendingOtpUser.email}.`
                : 'Access system optimization, storage cleaners, and remote controls.'}
            </p>
          </div>

          {/* Validation Error Banner */}
          {errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{errorMsg}</span>
            </div>
          )}

          {noticeMsg && !errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
              {noticeMsg}
            </div>
          )}

          {pendingOtpUser ? (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  6-Digit Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  autoFocus
                  placeholder="123456"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full py-3 px-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-center text-lg font-bold tracking-[0.5em] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-volt-400"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting || otpInput.length !== 6}
                className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-volt-400 dark:hover:bg-volt-300 dark:text-obsidian-950 text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? 'Verifying...' : 'Verify Email'}
              </button>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleResendOtp}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white underline cursor-pointer disabled:opacity-50"
                >
                  Resend code
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLogin(pendingOtpUser);
                    setPendingOtpUser(null);
                    setOtpInput('');
                    onClose();
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  Verify later
                </button>
              </div>
            </form>
          ) : (
            <>
          {/* 1. Credentials Form First */}
          <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
            {isSignUp && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="Jane Doe"
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-volt-400 focus:bg-white dark:focus:bg-white/10 transition-all shadow-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                {isSignUp ? 'Username' : 'Username or Email'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  type="text"
                  required
                  maxLength={isSignUp ? 7 : undefined}
                  placeholder={isSignUp ? '4-7 alphanumeric' : 'username or email'}
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-volt-400 focus:bg-white dark:focus:bg-white/10 transition-all shadow-sm"
                />
              </div>
            </div>

            {isSignUp && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-volt-400 focus:bg-white dark:focus:bg-white/10 transition-all shadow-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-volt-400 focus:bg-white dark:focus:bg-white/10 transition-all shadow-sm"
                />
              </div>
            </div>

            {isSignUp && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-volt-400 focus:bg-white dark:focus:bg-white/10 transition-all shadow-sm"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-volt-400 dark:hover:bg-volt-300 dark:text-obsidian-950 text-xs font-bold transition-all shadow-md dark:shadow-volt flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>{isSubmitting ? 'Authenticating...' : isSignUp ? 'Create Account' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* 2. Minimalist Divider */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px bg-slate-200 dark:bg-white/10 flex-1" />
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2">
              or continue with
            </span>
            <div className="h-px bg-slate-200 dark:bg-white/10 flex-1" />
          </div>

          {/* 3. OAuth Sign-In Buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleOAuthLogin('google')}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-white hover:bg-slate-50 dark:bg-white/5 dark:hover:bg-white/10 text-slate-800 dark:text-white text-xs font-bold flex items-center justify-center gap-2.5 transition-colors shadow-sm cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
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
              <span>Continue with Google</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleOAuthLogin('facebook')}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-white hover:bg-slate-50 dark:bg-white/5 dark:hover:bg-white/10 text-slate-800 dark:text-white text-xs font-bold flex items-center justify-center gap-2.5 transition-colors shadow-sm cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#1877F2">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              <span>Continue with Facebook</span>
            </button>
          </div>

          {/* 4. Clean Footer Switcher */}
          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10 text-center">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrorMsg(null);
              }}
              className="text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
            >
              {isSignUp ? (
                <span>Already have an account? <strong className="text-slate-900 dark:text-volt-400 font-bold underline ml-1">Sign In</strong></span>
              ) : (
                <span>Don't have an account? <strong className="text-slate-900 dark:text-volt-400 font-bold underline ml-1">Sign Up</strong></span>
              )}
            </button>
          </div>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
