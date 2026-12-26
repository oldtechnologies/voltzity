// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ThemeProvider } from '@voltzity/ui';
import { MobileSettingsView } from '../src/views/MobileSettingsView';

describe('MobileSettingsView', () => {
  beforeEach(() => {
    const store: Record<string, string> = {};
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => { store[k] = v; },
        removeItem: (k: string) => { delete store[k]; },
        clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
      },
      configurable: true,
    });
    Object.defineProperty(window, 'matchMedia', {
      value: () => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }),
      configurable: true,
    });
  });

  it('renders all Desktop-aligned settings sections', () => {
    render(
      <ThemeProvider>
        <MobileSettingsView role="free" baseRole="free" isGuest={true} />
      </ThemeProvider>
    );

    expect(screen.getByText('System Details')).toBeInTheDocument();
    expect(screen.getByText('Subscription & Plan Details')).toBeInTheDocument();
    expect(screen.getByText('General Preferences')).toBeInTheDocument();
    expect(screen.getByText('Language & Region')).toBeInTheDocument();
    expect(screen.getByText('Theme & Appearance')).toBeInTheDocument();
    expect(screen.getByText('Safety Whitelist & Protected Apps')).toBeInTheDocument();
    expect(screen.getByText('System Diagnostics & Debugging Logs')).toBeInTheDocument();
    expect(screen.getAllByText('Check for Updates').length).toBeGreaterThan(0);
    expect(screen.queryByText('Role Switch Sandbox')).not.toBeInTheDocument();
  });

  it('supports adding and removing pinned apps in Safety Whitelist', () => {
    render(
      <ThemeProvider>
        <MobileSettingsView role="pro" baseRole="pro" isGuest={false} />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByText('Add App'));
    const input = screen.getByPlaceholderText(/Enter application name/i);
    fireEvent.change(input, { target: { value: 'Spotify' } });
    fireEvent.click(screen.getByText('Save App'));

    expect(screen.getByText('Spotify')).toBeInTheDocument();
    expect(screen.getByText('Pinned')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle('Remove Spotify from whitelist'));
    expect(screen.queryByText('Spotify')).not.toBeInTheDocument();
  });

  it('shows Role Switch Sandbox only for authenticated developer or admin', () => {
    const onChangeRole = vi.fn();
    render(
      <ThemeProvider>
        <MobileSettingsView role="developer" baseRole="developer" isGuest={false} onChangeRole={onChangeRole} />
      </ThemeProvider>
    );

    expect(screen.getByText('Role Switch Sandbox')).toBeInTheDocument();
    fireEvent.click(screen.getByText('pro'));
    expect(onChangeRole).toHaveBeenCalledWith('pro');
  });
});
