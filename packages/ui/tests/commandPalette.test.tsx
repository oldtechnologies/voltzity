import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CommandPalette } from '../src/components/CommandPalette';

describe('CommandPalette', () => {
  it('renders default commands when open and filters by query', () => {
    const handleClose = vi.fn();
    render(<CommandPalette isOpen={true} onClose={handleClose} />);

    expect(screen.getByPlaceholderText(/Type a command/i)).toBeInTheDocument();
    expect(screen.getByText('Purge RAM Working Set')).toBeInTheDocument();
    expect(screen.getByText('Optimize Battery & Power Draw')).toBeInTheDocument();
    expect(screen.getByText('Unload Inactive Browser Tabs')).toBeInTheDocument();

    const input = screen.getByPlaceholderText(/Type a command/i);
    fireEvent.change(input, { target: { value: 'purge' } });

    expect(screen.getByText('Purge RAM Working Set')).toBeInTheDocument();
    expect(screen.queryByText('Unload Inactive Browser Tabs')).not.toBeInTheDocument();
  });

  it('triggers action selection and closes', () => {
    const handleClose = vi.fn();
    const customActionFn = vi.fn();

    render(
      <CommandPalette
        isOpen={true}
        onClose={handleClose}
        actions={[
          {
            id: 'custom-action',
            title: 'Custom Action Execution',
            category: 'Testing',
            onSelect: customActionFn,
          },
        ]}
      />
    );

    const actionItem = screen.getByText('Custom Action Execution');
    fireEvent.click(actionItem);

    expect(customActionFn).toHaveBeenCalledTimes(1);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('triggers onUpgrade instead of onSelect for proOnly action when isPro is false', () => {
    const handleClose = vi.fn();
    const handleUpgrade = vi.fn();
    const proActionFn = vi.fn();

    render(
      <CommandPalette
        isOpen={true}
        onClose={handleClose}
        isPro={false}
        onUpgrade={handleUpgrade}
        actions={[
          {
            id: 'pro-action',
            title: 'Pro Only Action',
            category: 'Testing',
            proOnly: true,
            onSelect: proActionFn,
          },
        ]}
      />
    );

    fireEvent.click(screen.getByText('Pro Only Action'));

    expect(handleUpgrade).toHaveBeenCalledTimes(1);
    expect(proActionFn).not.toHaveBeenCalled();
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('executes proOnly action when isPro is true', () => {
    const handleClose = vi.fn();
    const handleUpgrade = vi.fn();
    const proActionFn = vi.fn();

    render(
      <CommandPalette
        isOpen={true}
        onClose={handleClose}
        isPro={true}
        onUpgrade={handleUpgrade}
        actions={[
          {
            id: 'pro-action',
            title: 'Pro Only Action',
            category: 'Testing',
            proOnly: true,
            onSelect: proActionFn,
          },
        ]}
      />
    );

    fireEvent.click(screen.getByText('Pro Only Action'));

    expect(proActionFn).toHaveBeenCalledTimes(1);
    expect(handleUpgrade).not.toHaveBeenCalled();
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('navigates to the matching view when a default search action is clicked', () => {
    const handleClose = vi.fn();
    const handleNavigate = vi.fn();

    render(
      <CommandPalette
        isOpen={true}
        onClose={handleClose}
        onNavigate={handleNavigate}
      />
    );

    const input = screen.getByPlaceholderText(/Type a command/i);
    fireEvent.change(input, { target: { value: 'purge' } });
    fireEvent.click(screen.getByText('Purge RAM Working Set'));

    expect(handleNavigate).toHaveBeenCalledWith('memory');
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
