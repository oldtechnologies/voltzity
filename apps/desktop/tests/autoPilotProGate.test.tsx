// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AutoPilotView } from '../src/views/AutoPilotView';

const mockListOptimizationHistory = vi.fn();

vi.mock('../src/services/tauri/voltzService', () => ({
  voltzService: {
    listOptimizationHistory: (...args: unknown[]) => mockListOptimizationHistory(...args),
    getMemoryTelemetry: vi.fn().mockResolvedValue(null),
    getBatteryTelemetry: vi.fn().mockResolvedValue(null),
    getProcessTelemetry: vi.fn().mockResolvedValue([]),
    trimMemoryCache: vi.fn().mockResolvedValue(0),
    recordOptimizationAction: vi.fn().mockResolvedValue(undefined),
    freezeAppProcess: vi.fn().mockResolvedValue(undefined),
  },
}));

describe('AutoPilotView Pro Gate and Action Separation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('locks all automation rules for free users and invokes onUpgrade on click', async () => {
    mockListOptimizationHistory.mockResolvedValue([]);
    const onUpgrade = vi.fn();

    render(<AutoPilotView role="free" onUpgrade={onUpgrade} />);

    expect(screen.getByText('Battery Automation')).toBeInTheDocument();
    expect(screen.getByText('Memory Automation')).toBeInTheDocument();
    expect(screen.getByText('Apps Automation')).toBeInTheDocument();
    expect(screen.getByText('Storage Automation')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Auto Low Power / Eco-Mode'));
    expect(onUpgrade).toHaveBeenCalledTimes(1);
  });

  it('separates Recent Automated Actions from Recent Manual Actions for Pro users', async () => {
    mockListOptimizationHistory.mockResolvedValue([
      {
        id: 1,
        timestamp: new Date().toISOString(),
        action_taken: 'Auto-Pilot: Auto Memory Compaction & Swap Guard',
        target: 'RAM 82%',
        freed_bytes: 104857600,
      },
      {
        id: 2,
        timestamp: new Date().toISOString(),
        action_taken: 'Hibernate Memory Targets',
        target: '2 background apps',
        freed_bytes: 524288000,
      },
    ]);

    render(<AutoPilotView role="pro" onUpgrade={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(/Auto-Pilot: Auto Memory Compaction & Swap Guard/)).toBeInTheDocument();
      expect(screen.getByText(/Hibernate Memory Targets/)).toBeInTheDocument();
    });

    expect(screen.getByText('Recent Automated Actions')).toBeInTheDocument();
    expect(screen.getByText('Recent Manual Actions')).toBeInTheDocument();
  });
});
