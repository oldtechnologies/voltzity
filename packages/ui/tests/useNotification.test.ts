import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useNotification } from '../src/hooks/useNotification';

describe('useNotification', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('auto-dismisses notification after configured duration', () => {
    const { result } = renderHook(() => useNotification(1000));

    act(() => {
      result.current.notify('Saved successfully', 'success');
    });
    expect(result.current.notification).toEqual({
      message: 'Saved successfully',
      type: 'success',
    });

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.notification).toBeNull();
  });

  it('cancels previous timer when a new notification replaces it', () => {
    const { result } = renderHook(() => useNotification(1000));

    act(() => {
      result.current.notify('First', 'info');
    });
    act(() => {
      vi.advanceTimersByTime(600);
      result.current.notify('Second', 'error');
    });

    // At t=1000 (400ms after Second), Second must still be visible
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(result.current.notification).toEqual({ message: 'Second', type: 'error' });

    // At t=1600 (1000ms after Second), Second dismisses
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(result.current.notification).toBeNull();
  });
});
