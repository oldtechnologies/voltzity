// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MobileSyncProvider, useMobileSync } from '../src/context/MobileSyncContext';

class MockWebSocket {
  static OPEN = 1;
  static instances: MockWebSocket[] = [];
  readyState = MockWebSocket.OPEN;
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: (() => void) | null = null;
  send = vi.fn();
  close = vi.fn();

  constructor(_url: string) {
    MockWebSocket.instances.push(this);
  }
}

const SyncProbe = () => {
  const { isPaired, desktopCpuPercent, desktopRamPressure, desktopBatteryPercent, initiateConnection } =
    useMobileSync();
  return (
    <div>
      <button type="button" onClick={() => initiateConnection('pin', '123456')}>
        Connect
      </button>
      <span data-testid="paired">{String(isPaired)}</span>
      <span data-testid="cpu">{desktopCpuPercent}</span>
      <span data-testid="ram">{desktopRamPressure}</span>
      <span data-testid="batt">{desktopBatteryPercent}</span>
    </div>
  );
};

describe('MobileSyncContext live TelemetryUpdate', () => {
  const originalWs = globalThis.WebSocket;

  beforeEach(() => {
    MockWebSocket.instances = [];
    (globalThis as unknown as { WebSocket: typeof MockWebSocket }).WebSocket = MockWebSocket;
  });

  afterEach(() => {
    globalThis.WebSocket = originalWs;
  });

  it('updates desktopCpuPercent, desktopRamPressure, and desktopBatteryPercent from TelemetryUpdate', () => {
    render(
      <MobileSyncProvider>
        <SyncProbe />
      </MobileSyncProvider>
    );

    act(() => {
      screen.getByText('Connect').click();
    });

    const ws = MockWebSocket.instances[0];
    expect(ws).toBeDefined();

    act(() => {
      ws.onopen?.();
      ws.onmessage?.({
        data: JSON.stringify({
          type: 'PairResponse',
          payload: { success: true, session_token: 'tok_1', desktop_id: 'MacBook-Pro', mode: 'temporary' },
        }),
      } as MessageEvent);
    });

    expect(screen.getByTestId('paired').textContent).toBe('true');

    act(() => {
      ws.onmessage?.({
        data: JSON.stringify({
          type: 'TelemetryUpdate',
          payload: {
            memory: { pressure_percentage: 72.4 },
            cpu_percent: 31.8,
            battery_percent: 87,
            top_apps: [],
          },
        }),
      } as MessageEvent);
    });

    expect(screen.getByTestId('cpu').textContent).toBe('31.8');
    expect(screen.getByTestId('ram').textContent).toBe('72');
    expect(screen.getByTestId('batt').textContent).toBe('87');
  });
});
