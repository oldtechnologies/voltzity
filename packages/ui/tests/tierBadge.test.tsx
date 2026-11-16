import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TierBadge } from '../src/components/TierBadge';

describe('TierBadge', () => {
  it('renders Free tier pill and triggers onUpgrade on click', () => {
    const handleUpgrade = vi.fn();
    render(<TierBadge tier="Free" onUpgrade={handleUpgrade} />);

    const freePill = screen.getByText('FREE');
    expect(freePill).toBeInTheDocument();
    expect(screen.queryByText(/Upgrade to Pro/i)).not.toBeInTheDocument();

    fireEvent.click(freePill);
    expect(handleUpgrade).toHaveBeenCalledTimes(1);
  });

  it('renders static Free tier pill without click handler or hover border when onUpgrade is omitted', () => {
    render(<TierBadge tier="Free" />);

    const freePill = screen.getByText('FREE');
    expect(freePill).toBeInTheDocument();
    const container = freePill.closest('div');
    expect(container).toHaveClass('cursor-default');
    expect(container).not.toHaveClass('cursor-pointer');
    expect(container).not.toHaveClass('hover:border-emerald-500');
  });

  it('renders Pro tier without upgrade button', () => {
    render(<TierBadge tier="Pro" />);

    expect(screen.getByText('PRO')).toBeInTheDocument();
    expect(screen.queryByText(/Upgrade to Pro/i)).not.toBeInTheDocument();
  });

  it('renders demo toggle when enabled', () => {
    const handleToggle = vi.fn();
    render(
      <TierBadge
        tier="Free"
        showDemoToggle={true}
        onToggleDemo={handleToggle}
      />
    );

    const toggleBtn = screen.getByText(/Toggle Demo/i);
    fireEvent.click(toggleBtn);
    expect(handleToggle).toHaveBeenCalledTimes(1);
  });
});
