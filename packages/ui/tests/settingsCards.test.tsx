// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import {
  ThemeAppearanceCard,
  LanguageRegionCard,
} from '../src/settings/SettingsOverviewCards';
import {
  SafetyWhitelistCard,
  RoleSandboxCard,
} from '../src/settings/SettingsPolicyCards';

describe('Shared Settings Cards', () => {
  it('renders LanguageRegionCard and triggers language callback', () => {
    const onSelect = vi.fn();
    render(<LanguageRegionCard selectedLanguage="system" onSelectLanguage={onSelect} />);

    fireEvent.click(screen.getByText('English (US)'));
    expect(onSelect).toHaveBeenCalledWith('en');
  });

  it('renders ThemeAppearanceCard with System, Light, and Dark', () => {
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

    render(
      <ThemeProvider>
        <ThemeAppearanceCard />
      </ThemeProvider>
    );

    expect(screen.getByText('System')).toBeInTheDocument();
    expect(screen.getByText('Light')).toBeInTheDocument();
    expect(screen.getByText('Dark')).toBeInTheDocument();
  });

  it('renders SafetyWhitelistCard and handles add/remove', () => {
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    render(
      <SafetyWhitelistCard
        systemApps={['Finder']}
        pinnedApps={['Xcode']}
        onAddApp={onAdd}
        onRemoveApp={onRemove}
      />
    );

    expect(screen.getByText('Finder')).toBeInTheDocument();
    expect(screen.getByText('System')).toBeInTheDocument();
    fireEvent.click(screen.getByTitle('Remove Xcode from whitelist'));
    expect(onRemove).toHaveBeenCalledWith('Xcode');
  });

  it('renders RoleSandboxCard with admin option only for admin baseRole', () => {
    const onChangeRole = vi.fn();
    const { rerender } = render(
      <RoleSandboxCard role="developer" baseRole="developer" onChangeRole={onChangeRole} />
    );
    expect(screen.queryByText('admin')).not.toBeInTheDocument();

    rerender(<RoleSandboxCard role="admin" baseRole="admin" onChangeRole={onChangeRole} />);
    expect(screen.getByText('admin')).toBeInTheDocument();
  });
});
