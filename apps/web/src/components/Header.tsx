import React from 'react';
import { useTheme, VoltLogo } from '@voltzity/ui';
import { Sun, Moon, Monitor } from 'lucide-react';
import { HEADER_NAV, SITE_CONFIG } from '../config/site';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

const THEME_LABELS = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
} as const;

/**
 * Sticky 64px top header matching the OldTech / Sifony / Locution spec.
 */
export const Header: React.FC<HeaderProps> = ({ currentPath, onNavigate }) => {
  const { theme, setTheme } = useTheme();

  const handleCycleTheme = () => {
    const next = theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system';
    setTheme(next);
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string, external: boolean) => {
    if (external) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <a
          href="/"
          className="brand-link"
          onClick={(e) => handleLinkClick(e, '/', false)}
        >
          <VoltLogo size={28} />
          <span>{SITE_CONFIG.name}</span>
        </a>

        <div className="header-right">
          <nav className="header-nav" aria-label="Primary">
            {HEADER_NAV.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href, item.external)}
                className={`header-nav-link ${
                  currentPath === item.href ? 'header-nav-link--active' : ''
                }`}
                {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleCycleTheme}
            className="theme-toggle"
            aria-label={`Theme: ${THEME_LABELS[theme]}. Click to switch theme.`}
            title={`Theme: ${THEME_LABELS[theme]}`}
          >
            {theme === 'light' ? (
              <Sun size={18} />
            ) : theme === 'dark' ? (
              <Moon size={18} />
            ) : (
              <Monitor size={18} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
