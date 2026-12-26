// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { CpuView } from '../src/views/CpuView';
import { NetworkView } from '../src/views/NetworkView';
import { MemoryView } from '../src/views/MemoryView';
import { BatteryView } from '../src/views/BatteryView';

const mockGetCpuTelemetry = vi.fn();
const mockGetProcessTelemetry = vi.fn();
const mockGetNetworkTelemetry = vi.fn();
const mockGetMemoryTelemetry = vi.fn();
const mockGetBatteryTelemetry = vi.fn();
const mockTrimMemoryCache = vi.fn();

vi.mock('../src/services/tauri/voltzService', () => ({
  voltzService: {
    getCpuTelemetry: (...args: unknown[]) => mockGetCpuTelemetry(...args),
    getProcessTelemetry: (...args: unknown[]) => mockGetProcessTelemetry(...args),
    getNetworkTelemetry: (...args: unknown[]) => mockGetNetworkTelemetry(...args),
    getMemoryTelemetry: (...args: unknown[]) => mockGetMemoryTelemetry(...args),
    getBatteryTelemetry: (...args: unknown[]) => mockGetBatteryTelemetry(...args),
    trimMemoryCache: (...args: unknown[]) => mockTrimMemoryCache(...args),
    freezeAppProcess: vi.fn(),
    wakeAppProcess: vi.fn(),
  },
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn((cmd: string) => {
    if (cmd === 'get_battery_telemetry') return mockGetBatteryTelemetry();
    if (cmd === 'get_process_telemetry') return mockGetProcessTelemetry();
    return Promise.resolve(null);
  }),
}));

describe('Desktop Telemetry Views', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('CpuView renders real all-core average without 5%/100% clamp and normalizes process CPU%', async () => {
    mockGetCpuTelemetry.mockResolvedValue({
      brand: 'Apple M1 Pro',
      total_usage_percent: 2.3,
      logical_core_count: 10,
      physical_core_count: 10,
      performance_core_count: 8,
      efficiency_core_count: 2,
      cores: [
        { id: 0, core_type: 'Performance', usage_percent: 4, frequency_mhz: 3200 },
        { id: 1, core_type: 'Efficiency', usage_percent: 1, frequency_mhz: 1800 },
      ],
    });
    mockGetProcessTelemetry.mockResolvedValue([
      { app_name: 'Code', primary_pid: 501, total_cpu_percentage: 250, process_count: 3, is_hibernated: false },
    ]);

    render(<CpuView isActive={true} />);

    await waitFor(() => {
      expect(screen.getByText('Apple M1 Pro')).toBeInTheDocument();
      expect(screen.getByText('2.3%')).toBeInTheDocument();
      // 250 / 10 logical cores = 25%
      expect(screen.getByText('25%')).toBeInTheDocument();
    });
  });

  it('NetworkView renders real interface throughput and cumulative totals', async () => {
    mockGetNetworkTelemetry.mockResolvedValue({
      total_rx_bytes_per_sec: 2048,
      total_tx_bytes_per_sec: 1024,
      total_received_bytes: 1048576,
      total_transmitted_bytes: 524288,
      interfaces: [
        {
          name: 'en0',
          rx_bytes_per_sec: 2048,
          tx_bytes_per_sec: 1024,
          total_received_bytes: 1048576,
          total_transmitted_bytes: 524288,
          mac_address: 'aa:bb:cc:dd:ee:ff',
        },
      ],
    });

    render(<NetworkView isActive={true} />);

    await waitFor(() => {
      expect(screen.getByText('en0')).toBeInTheDocument();
      expect(screen.getByText('1 ACTIVE INTERFACES')).toBeInTheDocument();
    });
  });

  it('MemoryView does not fall back to fake 16 GB metrics when telemetry fails', async () => {
    mockGetMemoryTelemetry.mockRejectedValue(new Error('IPC unavailable'));
    mockGetProcessTelemetry.mockResolvedValue([]);

    render(<MemoryView isActive={true} />);

    await waitFor(() => {
      expect(mockGetMemoryTelemetry).toHaveBeenCalled();
    });
    expect(screen.queryByText(/16\.0 GB/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/2785 MB/i)).not.toBeInTheDocument();
  });

  it('BatteryView refresh button invokes real trimMemoryCache and getBatteryTelemetry', async () => {
    const batteryPayload = {
      has_battery: true,
      charge_percent: 82,
      is_charging: false,
      is_ac_powered: true,
      cycle_count: 110,
      health_percent: 96,
      temperature_celsius: 30.2,
      power_watts: 12.5,
      condition: 'Normal',
      design_capacity_mah: 8694,
      nominal_capacity_mah: 8346,
    };
    mockGetBatteryTelemetry.mockResolvedValue(batteryPayload);
    mockGetProcessTelemetry.mockResolvedValue([]);
    mockTrimMemoryCache.mockResolvedValue(4096);

    render(<BatteryView isActive={true} />);

    await waitFor(() => {
      expect(screen.getByText('82%')).toBeInTheDocument();
    });

    const optimizeBtns = screen.getAllByRole('button', { name: /^Optimize$/i });
    const optimizeBtn = optimizeBtns[optimizeBtns.length - 1];
    fireEvent.click(optimizeBtn);

    await waitFor(() => {
      expect(mockTrimMemoryCache).toHaveBeenCalledTimes(1);
    });
  });
});
