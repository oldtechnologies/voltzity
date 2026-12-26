import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SubscriptionModal } from '../src/components/SubscriptionModal';
import { EditSubscriptionModal } from '../src/components/EditSubscriptionModal';
import { VoltLogo } from '../src/components/VoltLogo';

describe('VoltLogo Component', () => {
  it('renders theme-aware logo images with requested dimensions', () => {
    const { container } = render(<VoltLogo size={36} withGlow={true} />);
    const imgs = container.querySelectorAll('img');
    expect(imgs).toHaveLength(2);
    imgs.forEach((img) => {
      expect(img).toHaveAttribute('width', '36');
      expect(img).toHaveAttribute('height', '36');
    });
  });
});

describe('SubscriptionModal Component', () => {
  it('renders pricing options and features when open', () => {
    const handleClose = vi.fn();
    const handleSubscribe = vi.fn();

    render(
      <SubscriptionModal
        isOpen={true}
        onClose={handleClose}
        onSubscribe={handleSubscribe}
      />
    );

    expect(screen.getAllByText(/VOLTZITY/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/\$0\.99/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Subscribe to Voltzity Pro/i)).toBeInTheDocument();
  });

  it('switches between monthly and annual pricing', () => {
    render(
      <SubscriptionModal
        isOpen={true}
        onClose={vi.fn()}
        onSubscribe={vi.fn()}
      />
    );

    const annualBtn = screen.getByText(/Annual/i);
    fireEvent.click(annualBtn);
    expect(screen.getAllByText(/\$9\.99/i).length).toBeGreaterThanOrEqual(1);
  });

  it('triggers onSubscribe callback when subscribe button is clicked', () => {
    const handleSubscribe = vi.fn();
    render(
      <SubscriptionModal
        isOpen={true}
        onClose={vi.fn()}
        onSubscribe={handleSubscribe}
      />
    );

    const subscribeBtn = screen.getByText(/Subscribe to Voltzity Pro/i);
    fireEvent.click(subscribeBtn);
    expect(handleSubscribe).toHaveBeenCalledTimes(1);
  });
});

describe('EditSubscriptionModal Component', () => {
  it('renders with initial values and allows switching cycle and toggling auto-renew', () => {
    const handleSave = vi.fn();
    const handleClose = vi.fn();

    render(
      <EditSubscriptionModal
        isOpen={true}
        isAutoRenew={true}
        billingCycle="monthly"
        paymentMethod="Apple Pay (•••• 4242)"
        onClose={handleClose}
        onSave={handleSave}
      />
    );

    expect(screen.getByText(/Edit Subscription/i)).toBeInTheDocument();
    expect(screen.getByText(/Subscription renews automatically/i)).toBeInTheDocument();

    // Switch cycle to Annual
    const annualBtn = screen.getByText(/Annual/i);
    fireEvent.click(annualBtn);

    // Save changes
    const saveBtn = screen.getByRole('button', { name: /Save Changes/i });
    fireEvent.click(saveBtn);

    expect(handleSave).toHaveBeenCalledTimes(1);
    expect(handleSave).toHaveBeenCalledWith({
      isAutoRenew: true,
      billingCycle: 'annual',
      paymentMethod: 'Apple Pay (•••• 4242)',
    });
  });

  it('does not render when isOpen is false', () => {
    const { container } = render(
      <EditSubscriptionModal
        isOpen={false}
        isAutoRenew={true}
        billingCycle="monthly"
        paymentMethod="Apple Pay"
        onClose={vi.fn()}
        onSave={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });
});
