import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Crown, Sparkles } from 'lucide-react';
import { VoltLogo } from './VoltLogo';

/**
 * Props for the SubscriptionModal component.
 */
export interface SubscriptionModalProps {
  /** Whether the modal is currently open. */
  isOpen: boolean;
  /** Callback triggered when user dismisses the modal. */
  onClose: () => void;
  /** Callback triggered when user upgrades to Pro. */
  onSubscribe: () => void;
}

/**
 * High-conversion Voltzity Pro subscription modal ($0.99/month, $9.99/year).
 *
 * @param props - Modal state and upgrade triggers.
 * @returns Animated Pro entitlement modal.
 */
export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  onSubscribe,
}) => {
  const [billingCycle, setBillingCycle] = React.useState<'monthly' | 'annual'>('monthly');

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Voltzity Pro Subscription"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal Window Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#0e1422] border border-slate-200 dark:border-white/10 p-6 shadow-2xl z-10 text-slate-900 dark:text-slate-100"
        >
          {/* Close button */}
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Header & Logo */}
          <div className="flex flex-col items-center text-center">
            <VoltLogo size={42} withGlow={true} />
            <div className="flex items-center gap-1.5 mt-3">
              <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                VOLTZITY <span className="text-emerald-600 dark:text-volt-400">PRO</span>
              </h3>
              <Crown className="w-5 h-5 text-amber-500 fill-current" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
              Unlock intelligent background automation, project cache cleaners, and phone remote control.
            </p>
          </div>

          {/* Billing Cycle Switcher */}
          <div className="mt-5 flex items-center justify-center">
            <div className="flex items-center bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200 dark:border-white/10 text-xs">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  billingCycle === 'monthly'
                    ? 'bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Monthly ($0.99/mo)
              </button>
              <button
                onClick={() => setBillingCycle('annual')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                  billingCycle === 'annual'
                    ? 'bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <span>Annual ($9.99/yr)</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 font-bold">
                  SAVE 16%
                </span>
              </button>
            </div>
          </div>

          {/* Pricing Highlight */}
          <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5 flex items-baseline justify-center gap-1">
            <span className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white">
              {billingCycle === 'monthly' ? '$0.99' : '$9.99'}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {billingCycle === 'monthly' ? '/ month' : '/ year'}
            </span>
          </div>

          {/* Feature List */}
          <div className="mt-5 space-y-2.5 text-xs">
            {[
              'Automatic background RAM relief when memory crosses 80%',
              'Safe automated idle browser tab discarding via tabs.discard()',
              'Deep project cache cleaner (stale node_modules, target, DerivedData)',
              'Encrypted local Wi-Fi pairing for iPhone & Android remote control',
              'Priority software updates and early feature access',
            ].map((feature, i) => (
              <div key={i} className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
                <div className="p-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-volt-400 mt-0.5 shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
                <span>{feature}</span>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-col gap-2">
            <button
              onClick={() => {
                onSubscribe();
                onClose();
              }}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-volt-400 dark:hover:bg-volt-300 text-white dark:text-obsidian-950 font-bold text-xs uppercase tracking-wider transition-all duration-200 shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Subscribe to Voltzity Pro</span>
            </button>
            <p className="text-[11px] text-center text-slate-400 mt-1">
              Cancel anytime with 1 click. Zero lock-in.
            </p>
          </div>
        </motion.div>
      </div>
      )}
    </AnimatePresence>
  );
};
