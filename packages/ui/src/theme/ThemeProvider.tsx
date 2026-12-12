import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Supported UI color scheme modes.
 */
export type ThemeMode = 'light' | 'dark' | 'system';

/**
 * Resolved active color scheme rendered on screen.
 */
export type ResolvedTheme = 'light' | 'dark';

/**
 * Contract for the Theme Context.
 */
export interface ThemeContextValue {
  /** The currently configured user preference mode. */
  theme: ThemeMode;
  /** The actual active theme rendered on DOM. */
  resolvedTheme: ResolvedTheme;
  /** Function to update the active theme mode. */
  setTheme: (mode: ThemeMode) => void;
}

/** React context holding theme state. */
const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

/**
 * Props for the ThemeProvider component.
 */
export interface ThemeProviderProps {
  /** Child React elements. */
  children: React.ReactNode;
  /** Default theme mode if none is stored. */
  defaultTheme?: ThemeMode;
  /** LocalStorage persistence key. */
  storageKey?: string;
}

/**
 * Liquid Glass Theme Provider managing Light, Dark, and System modes.
 *
 * @param props - Component configuration properties.
 * @returns React context provider wrapping children.
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  defaultTheme = 'system',
  storageKey = 'voltzity-ui-theme',
}) => {
  /** Currently selected theme mode preference. */
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(storageKey);
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
          return stored;
        }
      } catch {
        // Ignore restricted storage environments
      }
    }
    return defaultTheme;
  });

  /** Resolved theme actively applied to DOM document. */
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('dark');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const updateResolvedTheme = () => {
      let resolved: ResolvedTheme;
      if (theme === 'system') {
        resolved = mediaQuery.matches ? 'dark' : 'light';
      } else {
        resolved = theme;
      }

      setResolvedTheme(resolved);

      const root = document.documentElement;
      if (resolved === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    updateResolvedTheme();

    const listener = () => {
      if (theme === 'system') {
        updateResolvedTheme();
      }
    };

    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, [theme]);

  /** Updates theme state and synchronizes with localStorage. */
  const setTheme = useCallback(
    (newTheme: ThemeMode) => {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(storageKey, newTheme);
        } catch {
          // Ignore restricted storage environments
        }
      }
      setThemeState(newTheme);
    },
    [storageKey]
  );

  /** Memoized theme context value. */
  const contextValue = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
    }),
    [theme, resolvedTheme, setTheme]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

/**
 * Custom hook to access the current Voltzity theme and toggle functions.
 * Falls back to a safe default `'system'` / `'dark'` context when used outside a [`ThemeProvider`].
 *
 * @returns Active [`ThemeContextValue`].
 */
export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      theme: 'system',
      resolvedTheme: 'dark',
      setTheme: () => {},
    };
  }
  return context;
};
