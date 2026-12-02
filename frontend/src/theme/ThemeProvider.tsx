import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { ThemeContext } from './context';
import { applyTheme, savedTheme, saveTheme, systemDarkQuery, type Theme } from './theme';

/**
 * Holds the colour theme and applies it. Unlike the language, a theme change needs no remount: every colour is a CSS
 * token, so changing `data-theme` repaints the page with input intact. With "System" it follows the operating system
 * live (a phone switching to dark at sunset).
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(savedTheme);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== 'system') return;
    const query = systemDarkQuery();
    if (!query) return;
    const follow = () => applyTheme('system');
    query.addEventListener('change', follow);
    return () => {
      query.removeEventListener('change', follow);
    };
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: (next: Theme) => {
        saveTheme(next);
        setTheme(next);
      },
    }),
    [theme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
