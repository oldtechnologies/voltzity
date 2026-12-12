import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Notification banner severity variants.
 */
export type NotificationType = 'info' | 'success' | 'error';

/**
 * Notification state payload.
 */
export interface NotificationState {
  /** Human-readable notification message. */
  message: string;
  /** Visual severity variant. */
  type: NotificationType;
}

/**
 * Return contract for {@link useNotification}.
 */
export interface UseNotificationResult {
  /** Currently active notification or `null` when dismissed. */
  notification: NotificationState | null;
  /** Displays a notification and schedules auto-dismissal. */
  notify: (message: string, type?: NotificationType) => void;
  /** Immediately dismisses any active notification and clears pending timers. */
  clearNotification: () => void;
}

/**
 * Manages transient toast/banner notifications with automatic timer cleanup on unmount
 * and safe replacement when overlapping notifications are triggered.
 *
 * @param durationMs - Auto-dismiss timeout in milliseconds (defaults to `3500`).
 * @returns Notification state and control callbacks.
 */
export function useNotification(durationMs: number = 3500): UseNotificationResult {
  const [notification, setNotification] = useState<NotificationState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const clearNotification = useCallback(() => {
    clearTimer();
    setNotification(null);
  }, [clearTimer]);

  const notify = useCallback(
    (message: string, type: NotificationType = 'info') => {
      clearTimer();
      setNotification({ message, type });
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        setNotification(null);
      }, durationMs);
    },
    [clearTimer, durationMs]
  );

  useEffect(() => {
    return clearTimer;
  }, [clearTimer]);

  return { notification, notify, clearNotification };
}
