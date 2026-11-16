import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RamGauge } from '../src/components/RamGauge';

describe('RamGauge', () => {
  it('renders percentage and pressure status', () => {
    render(
      <RamGauge
        pressurePercentage={72.4}
        status="Warning"
        totalBytes={17179869184} // 16 GB
        usedBytes={12429484032} // 11.5 GB
        activeBytes={8589934592}
      />
    );

    expect(screen.getByText('72%')).toBeInTheDocument();
    expect(screen.getByText('Warning')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('triggers onPurge callback when purge button is clicked', () => {
    const handlePurge = vi.fn();
    render(
      <RamGauge
        pressurePercentage={88}
        status="Critical"
        totalBytes={17179869184}
        usedBytes={15118284882}
        onPurge={handlePurge}
      />
    );

    const purgeBtn = screen.getByRole('button', { name: /Purge RAM Cache/i });
    expect(purgeBtn).toBeInTheDocument();

    fireEvent.click(purgeBtn);
    expect(handlePurge).toHaveBeenCalledTimes(1);
  });
});
