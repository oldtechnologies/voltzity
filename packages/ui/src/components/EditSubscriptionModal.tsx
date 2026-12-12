import React, { useState, useEffect } from 'react';
import { X, CreditCard, RefreshCw, Check, ShieldCheck } from 'lucide-react';
import { GlassButton } from './GlassButton';

/**
 * Subscription details payload emitted upon successful edit.
 */
export interface SubscriptionDetails {
  /** Whether automatic recurring renewal is enabled. */
  isAutoRenew: boolean;
  /** Active billing cycle frequency. */
  billingCycle: 'monthly' | 'annual';
  /** Display label for primary payment method. */
  paymentMethod: string;
}

/**
 * Props for the EditSubscriptionModal component.
 */
export interface EditSubscriptionModalProps {
  /** Whether the modal is currently visible. */
  isOpen: boolean;
  /** Initial auto-renewal status. */
  isAutoRenew: boolean;
  /** Initial billing cycle. */
  billingCycle: 'monthly' | 'annual';
  /** Initial payment method string. */
  paymentMethod: string;
  /** Callback invoked to close the modal. */
  onClose: () => void;
  /** Callback invoked when the user saves updated subscription settings. */
  onSave: (details: SubscriptionDetails) => void;
}

/**
 * Interactive Liquid Glass modal for updating Pro subscription preferences,
 * auto-renewal toggle, billing cycle frequency, and payment methods.
 *
 * @param props - Component configuration properties.
 * @returns Modal component or null when closed.
 */
export const EditSubscriptionModal: React.FC<EditSubscriptionModalProps> = ({
  isOpen,
  isAutoRenew: initialAutoRenew,
  billingCycle: initialBillingCycle,
  paymentMethod: initialPaymentMethod,
  onClose,
  onSave,
}) => {
  /** Local state tracking auto-renewal toggle. */
  const [autoRenew, setAutoRenew] = useState<boolean>(initialAutoRenew);
  /** Local state tracking selected billing cycle frequency. */
  const [cycle, setCycle] = useState<'monthly' | 'annual'>(initialBillingCycle);
  /** Local state tracking selected payment method. */
  const [payment, setPayment] = useState<string>(initialPaymentMethod);
  /** Feedback flag indicating successful save animation. */
  const [isSaved, setIsSaved] = useState<boolean>(false);

  // Sync initial props when opened
  useEffect(() => {
    setAutoRenew(initialAutoRenew);
    setCycle(initialBillingCycle);
    setPayment(initialPaymentMethod);
    setIsSaved(false);
  }, [isOpen, initialAutoRenew, initialBillingCycle, initialPaymentMethod]);

  // Lock body scroll and prevent background viewport interaction when open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  /** Standard payment method options available in mock mode */
  const paymentOptions: string[] = [
    'Apple Pay (•••• 4242)',
    'Visa Card (•••• 8888)',
    'Mastercard (•••• 1234)',
    'PayPal Account',
  ];

  /** Timer ref for delayed save dismissal cleanup. */
  const saveTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  /** Handles form submission and triggers parent callback */
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      isAutoRenew: autoRenew,
      billingCycle: cycle,
      paymentMethod: payment,
    });
    setIsSaved(true);
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      setIsSaved(false);
      onClose();
    }, 500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Manage Subscription"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xl animate-fade-in select-none"
      onWheel={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-[#0c101c] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Edit Subscription</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Manage renewal preferences and payment method
              </p>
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

        {isSaved && (
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-volt-400 text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>Subscription preferences saved successfully!</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {/* 1. Auto-Renewal Toggle */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-volt-400">
                <RefreshCw className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-900 dark:text-white block">Auto-Renewal</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {autoRenew ? 'Subscription renews automatically' : 'Auto-renew disabled (manual renewal)'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAutoRenew(!autoRenew)}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                autoRenew ? 'bg-emerald-600 dark:bg-volt-400' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <div
                className={`bg-white dark:bg-obsidian-950 w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  autoRenew ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 2. Billing Cycle Frequency */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Billing Cycle
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCycle('monthly')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  cycle === 'monthly'
                    ? 'border-emerald-500 dark:border-volt-400 bg-emerald-500/10 text-emerald-950 dark:text-white'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <div className="font-bold">Monthly</div>
                <div className="text-[11px] text-emerald-600 dark:text-volt-400 font-mono mt-0.5 font-semibold">
                  $0.99 / month
                </div>
              </button>

              <button
                type="button"
                onClick={() => setCycle('annual')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  cycle === 'annual'
                    ? 'border-emerald-500 dark:border-volt-400 bg-emerald-500/10 text-emerald-950 dark:text-white'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <div className="font-bold flex items-center justify-between">
                  <span>Annual</span>
                  <span className="text-[9px] uppercase px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 font-mono">
                    Save 16%
                  </span>
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-volt-400 font-mono mt-0.5 font-semibold">
                  $9.99 / year
                </div>
              </button>
            </div>
          </div>

          {/* 3. Payment Method */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Payment Method
            </label>
            <div className="space-y-1.5">
              {paymentOptions.map((opt) => (
                <label
                  key={opt}
                  className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-colors ${
                    payment === opt
                      ? 'border-emerald-500 dark:border-volt-400 bg-emerald-500/5'
                      : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={payment === opt}
                      onChange={() => setPayment(opt)}
                      className="accent-emerald-600 dark:accent-volt-400"
                    />
                    <span className="font-medium text-slate-900 dark:text-white text-xs">{opt}</span>
                  </div>
                  {payment === opt && (
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-volt-400 shrink-0" />
                  )}
                </label>
              ))}
            </div>
          </div>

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
