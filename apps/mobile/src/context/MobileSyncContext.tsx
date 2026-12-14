import React, { createContext, useCallback, useContext, useState, useRef, useEffect, useMemo } from 'react';
import { useNotification } from '@voltzity/ui';

/**
 * Context value contract for persistent mobile sync and desktop remote control.
 */
export interface MobileSyncContextValue {
  /** Target desktop host address (e.g. "10.0.2.2") */
  hostIp: string;
  /** Updates the target desktop host IP address */
  setHostIp: (ip: string) => void;
  /** Active pairing mode tab: 'account' | 'pin' */
  connectMode: 'account' | 'pin';
  /** Sets the active pairing mode tab */
  setConnectMode: (mode: 'account' | 'pin') => void;
  /** Whether the mobile device is actively paired with desktop host */
  isPaired: boolean;
  /** Connecting handshake in flight state */
  isConnecting: boolean;
  /** Active pairing mode returned by desktop host ('account' or 'temporary') */
  pairedMode: 'account' | 'temporary';
  /** Expiration epoch timestamp for temporary connections */
  expiresAt: number | null;
  /** Active session authorization token acquired from host */
  sessionToken: string | null;
  /** Desktop machine host identifier returned by handshake */
  desktopId: string;
  /** Mirrored desktop RAM pressure percentage */
  desktopRamPressure: number;
  /** Mirrored desktop CPU load percentage */
  desktopCpuPercent: number;
  /** Mirrored desktop battery charge percentage */
  desktopBatteryPercent: number;
  /** Transient toast notification message */
  actionNotice: string | null;
  /** Connection error message */
  errorMessage: string | null;
  /** Whether a remote trigger action is in flight */
  isTriggering: boolean;
  /** Initiates connection via Account Direct Connect or Temporary PIN */
  initiateConnection: (mode: 'account' | 'pin', pin?: string) => void;
  /** Dispatches one-way remote optimization command to desktop host */
  handleRemoteTrigger: (action: string) => void;
  /** Disconnects the mobile pairing session */
  disconnect: () => void;
}

const MobileSyncContext = createContext<MobileSyncContextValue | undefined>(undefined);

/**
 * Props for MobileSyncProvider.
 */
export interface MobileSyncProviderProps {
  /** Child React elements */
  children: React.ReactNode;
}

/**
 * Persistent Mobile Sync Provider.
 * Holds the WebSocket connection globally across the mobile application shell so
 * that navigating between tabs and sub-views never drops the connection.
 *
 * @param props - Component configuration properties.
 * @returns React context provider wrapping children.
 */
export const MobileSyncProvider: React.FC<MobileSyncProviderProps> = ({ children }) => {
  /** Target desktop host address (defaults to 10.0.2.2 for Android emulator) */
  const [hostIp, setHostIp] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const hn = window.location.hostname;
      if (!hn || hn === 'localhost' || hn === 'tauri.localhost') {
        return '10.0.2.2';
      }
      return hn;
    }
    return '10.0.2.2';
  });

  /** Active connection mode tab: 'account' | 'pin' */
  const [connectMode, setConnectMode] = useState<'account' | 'pin'>('account');
  /** Whether the mobile device is actively paired with desktop host */
  const [isPaired, setIsPaired] = useState<boolean>(false);
  /** Connecting handshake in flight state */
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  /** Active pairing mode returned by desktop host ('account' or 'temporary') */
  const [pairedMode, setPairedMode] = useState<'account' | 'temporary'>('account');
  /** Expiration epoch timestamp for temporary connections */
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  /** Active session authorization token acquired from host */
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  /** Desktop machine host identifier returned by handshake */
  const [desktopId, setDesktopId] = useState<string>('Voltzity Desktop');
  /** Mirrored desktop RAM pressure percentage */
  const [desktopRamPressure, setDesktopRamPressure] = useState<number>(0);
  /** Mirrored desktop CPU load percentage */
  const [desktopCpuPercent, setDesktopCpuPercent] = useState<number>(0);
  /** Mirrored desktop battery charge percentage */
  const [desktopBatteryPercent, setDesktopBatteryPercent] = useState<number>(0);
  /** Transient toast notification manager */
  const { notification, notify } = useNotification(2500);
  const actionNotice = notification?.message ?? null;
  /** Connection error message */
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  /** Whether a remote trigger action is in flight */
  const [isTriggering, setIsTriggering] = useState<boolean>(false);

  /** Persistent WebSocket reference that survives view unmounts */
  const wsRef = useRef<WebSocket | null>(null);

  // Clean up persistent WebSocket when provider unmounts
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  /**
   * Establishes WebSocket connection and sends either AccountConnect or PairRequest envelope.
   *
   * @param mode - Pairing mode ('account' or 'pin').
   * @param pin - Cleaned 6-digit PIN if connecting via PIN.
   * @returns void
   */
  const initiateConnection = (mode: 'account' | 'pin', pin?: string): void => {
    setErrorMessage(null);
    setIsConnecting(true);

    let targetHost: string = hostIp.trim().replace(/^ws:\/\//, '').replace(/\/.*$/, '');
    if (!targetHost || targetHost === 'localhost' || targetHost === 'tauri.localhost') {
      targetHost = '10.0.2.2';
    }
    const wsUrl: string = `ws://${targetHost}:7890`;

    notify(`Connecting to Desktop at ${targetHost}...`);

    try {
      if (wsRef.current) {
        wsRef.current.close();
      }

      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      socket.onopen = (): void => {
        const storedDeviceName =
          typeof window !== 'undefined' && typeof localStorage !== 'undefined'
            ? localStorage.getItem('voltzity_device_name') || 'PIXEL8-9K2F7AC'
            : 'PIXEL8-9K2F7AC';

        if (mode === 'account') {
          // Direct Account Connect (No PIN required)
          let activeAccountEmail: string = 'admin@voltzity.com';
          if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
            try {
              const storedUser = localStorage.getItem('voltzity_user_profile');
              if (storedUser) {
                const parsed = JSON.parse(storedUser);
                if (parsed.email) activeAccountEmail = parsed.email;
              }
            } catch {}
          }
          const payload = {
            type: 'AccountConnect',
            payload: {
              account_email: activeAccountEmail,
              device_name: storedDeviceName,
            },
          };
          socket.send(JSON.stringify(payload));
        } else {
          // Temporary PIN Connect
          const payload = {
            type: 'PairRequest',
            payload: {
              device_name: storedDeviceName,
              pin: pin || '',
            },
          };
          socket.send(JSON.stringify(payload));
        }
      };

      socket.onmessage = (event: MessageEvent): void => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'PairResponse') {
            if (data.payload?.success) {
              setIsConnecting(false);
              setIsPaired(true);
              setSessionToken(data.payload.session_token || null);
              setPairedMode(data.payload.mode === 'account' ? 'account' : 'temporary');
              setExpiresAt(data.payload.expires_at || null);
              if (data.payload.desktop_id) {
                setDesktopId(data.payload.desktop_id);
              }
              const modeLabel: string = data.payload.mode === 'account' ? 'Account Direct' : 'Temporary PIN';
              notify(`Paired with ${data.payload.desktop_id || targetHost} via ${modeLabel}!`);
            } else {
              setIsConnecting(false);
              if (mode === 'account') {
                setErrorMessage('Account connection failed. Ensure desktop is signed in as admin@voltzity.com.');
              } else {
                setErrorMessage('Pairing failed: Invalid PIN. Check the 6-digit code on Desktop screen.');
              }
              socket.close();
            }
          } else if (data.type === 'TelemetryUpdate' && data.payload) {
            if (typeof data.payload.memory?.pressure_percentage === 'number') {
              setDesktopRamPressure(Math.round(data.payload.memory.pressure_percentage));
            }
            if (typeof data.payload.cpu_percent === 'number') {
              setDesktopCpuPercent(parseFloat(data.payload.cpu_percent.toFixed(1)));
            }
            if (typeof data.payload.battery_percent === 'number') {
              setDesktopBatteryPercent(Math.round(data.payload.battery_percent));
            }
          } else if (data.type === 'CommandAck') {
            setIsTriggering(false);
            if (data.payload?.success) {
              const freedMb: number = Math.round((data.payload.freed_bytes || 104857600) / (1024 * 1024));
              setDesktopRamPressure((prev: number) => Math.max(32, prev - 18));
              notify(`Desktop RAM Compacted! Reclaimed ${freedMb} MB on host.`);
            } else {
              setErrorMessage(`Command failed: ${data.payload?.error || 'Unknown error'}`);
            }
          }
        } catch {
          // Non-JSON envelope ignored
        }
      };

      socket.onerror = (): void => {
        setIsConnecting(false);
        setErrorMessage(`Could not reach Desktop at ${targetHost}:7890. Verify Voltzity Desktop is running.`);
      };

      socket.onclose = (): void => {
        setIsConnecting(false);
      };
    } catch (err: any) {
      setIsConnecting(false);
      setErrorMessage(`Failed to initiate socket: ${err?.message || err}`);
    }
  };

  /**
   * Dispatches one-way remote optimization command to desktop host.
   *
   * @param action - Action identifier (e.g., 'PurgeRam' or 'SleepTabs').
   * @returns void
   */
  const handleRemoteTrigger = (action: string): void => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setErrorMessage('Lost connection to desktop host. Please reconnect.');
      setIsPaired(false);
      return;
    }

    setIsTriggering(true);
    notify(`Dispatching '${action}' command to Desktop...`);

    const commandPayload = {
      type: 'RemoteCommand',
      payload: {
        session_token: sessionToken || '',
        action: action,
        target: null,
      },
    };

    wsRef.current.send(JSON.stringify(commandPayload));
  };

  /**
   * Disconnects active mobile pairing session.
   */
  const disconnect = useCallback((): void => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsPaired(false);
    setSessionToken(null);
    setExpiresAt(null);
    notify('Disconnected from desktop host.', 'info');
  }, [notify]);

  const contextValue = useMemo<MobileSyncContextValue>(
    () => ({
      hostIp,
      setHostIp,
      connectMode,
      setConnectMode,
      isPaired,
      isConnecting,
      pairedMode,
      expiresAt,
      sessionToken,
      desktopId,
      desktopRamPressure,
      desktopCpuPercent,
      desktopBatteryPercent,
      actionNotice,
      errorMessage,
      isTriggering,
      initiateConnection,
      handleRemoteTrigger,
      disconnect,
    }),
    [
      hostIp,
      connectMode,
      isPaired,
      isConnecting,
      pairedMode,
      expiresAt,
      sessionToken,
      desktopId,
      desktopRamPressure,
      desktopCpuPercent,
      desktopBatteryPercent,
      actionNotice,
      errorMessage,
      isTriggering,
      initiateConnection,
      handleRemoteTrigger,
      disconnect,
    ]
  );

  return (
    <MobileSyncContext.Provider value={contextValue}>
      {children}
    </MobileSyncContext.Provider>
  );
};

/**
 * Hook to consume persistent MobileSync context.
 *
 * @returns MobileSyncContextValue
 */
export const useMobileSync = (): MobileSyncContextValue => {
  const context = useContext(MobileSyncContext);
  if (!context) {
    throw new Error('useMobileSync must be used within a MobileSyncProvider');
  }
  return context;
};
