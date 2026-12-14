import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockInvoke = vi.fn();

vi.mock('@tauri-apps/api/core', () => ({
  invoke: mockInvoke,
}));

describe('voltzService IPC facade', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  it('invokes get_cpu_telemetry, get_network_telemetry, get_memory_telemetry, and get_battery_telemetry', async () => {
    const { voltzService } = await import('../src/services/tauri/voltzService');

    mockInvoke.mockResolvedValue({ ok: true });

    await voltzService.getCpuTelemetry();
    expect(mockInvoke).toHaveBeenCalledWith('get_cpu_telemetry');

    await voltzService.getNetworkTelemetry();
    expect(mockInvoke).toHaveBeenCalledWith('get_network_telemetry');

    await voltzService.getMemoryTelemetry();
    expect(mockInvoke).toHaveBeenCalledWith('get_memory_telemetry');

    await voltzService.getBatteryTelemetry();
    expect(mockInvoke).toHaveBeenCalledWith('get_battery_telemetry');

    await voltzService.trimMemoryCache();
    expect(mockInvoke).toHaveBeenCalledWith('trim_memory_cache');
  });
});
