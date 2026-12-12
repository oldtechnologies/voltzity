import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { NotificationState } from '../hooks/useNotification';

/**
 * Props for {@link ToastBanner}.
 */
export interface ToastBannerProps {
  /** Active notification payload, or `null` to hide. */
  notification: NotificationState | null;
  /** Optional callback to dismiss the banner manually. */
  onDismiss?: () => void;
  /** Optional extra CSS classes. */
  className?: string;
}

/**
 * Shared animated toast notification banner for Desktop, Mobile, and Web views.
 *
 * @param props - Banner notification state and dismissal callback.
 * @returns Animated banner element.
 */
export const ToastBanner: React.FC<ToastBannerProps> = ({
  notification,
  onDismiss,
  className = '',
}) => {
  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs font-medium shadow-lg ${
            notification.type === 'error'
              ? 'bg-red-500/15 border-red-500/30 text-red-600 dark:text-red-400'
              : notification.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-900/90 dark:bg-white/10 border-slate-700 dark:border-white/15 text-white'
          } ${className}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {notification.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <Info className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">{notification.message}</span>
          </div>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="p-0.5 rounded-md opacity-70 hover:opacity-100 transition-opacity shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
