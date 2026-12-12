// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { RemoteControlView } from '../src/views/RemoteControlView';
import { MobileAutoPilotView } from '../src/views/MobileAutoPilotView';

const mockInitiateConnection = vi.fn();
const mockHandleRemoteTrigger = vi.fn();
const mockDisconnect = vi.fn();
const mockSetConnectMode = vi.fn();

vi.mock('../src/context/MobileSyncContext', () => ({
  useMobileSync: () => ({
    connectMode: 'account',
    setConnectMode: mockSetConnectMode,
    isPaired: false,
    isConnecting: false,
    pairedMode: null,
    expiresAt: null,
    desktopId: null,
    desktopRamPressure: 42,
    desktopCpuPercent: 18,
    desktopBatteryPercent: 85,
    actionNotice: null,
    errorMessage: null,
    isTriggering: false,
    currentEpoch: 1700000000,
    initiateConnection: mockInitiateConnection,
    handleRemoteTrigger: mockHandleRemoteTrigger,
    disconnect: mockDisconnect,
  }),
}));

describe('Mobile PRO-Only Feature Gating', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('RemoteControlView blocks all clicks and invokes onUpgrade when not Pro', () => {
    const handleUpgrade = vi.fn();
    render(<RemoteControlView isPro={false} onUpgrade={handleUpgrade} />);

    expect(screen.getByText(/Mobile Sync is PRO Only/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Connect with Account/i));
    fireEvent.click(screen.getByText(/Temporary PIN/i));
    fireEvent.click(screen.getByText(/Unlock PRO/i));

    expect(handleUpgrade).toHaveBeenCalledTimes(3);
    expect(mockSetConnectMode).not.toHaveBeenCalled();
    expect(mockInitiateConnection).not.toHaveBeenCalled();
  });

  it('RemoteControlView allows pairing interactions when Pro', () => {
    const handleUpgrade = vi.fn();
    render(<RemoteControlView isPro={true} onUpgrade={handleUpgrade} />);

    expect(screen.queryByText(/Mobile Sync is PRO Only/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByText(/Temporary PIN/i));
    expect(mockSetConnectMode).toHaveBeenCalledWith('pin');
    expect(handleUpgrade).not.toHaveBeenCalled();
  });

  it('MobileAutoPilotView blocks profile and sync clicks and invokes onUpgrade when locked', () => {
    const handleUpgrade = vi.fn();
    render(<MobileAutoPilotView role="free" onUpgrade={handleUpgrade} />);

    expect(screen.getByText(/Auto-Pilot is PRO Only/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText('Battery'));
    fireEvent.click(screen.getByText('Sync'));
    fireEvent.click(screen.getByText(/Unlock PRO/i));

    expect(handleUpgrade).toHaveBeenCalledTimes(3);
    expect(screen.queryByText(/Synchronized rules with desktop/i)).not.toBeInTheDocument();
  });
});
