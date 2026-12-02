/**
 * The colour theme: light, dark, or the operating system's (the default). The choice is applied as `data-theme` on
 * `<html>` (always the resolved `light` or `dark`), which the tokens in index.css and the `dark:` variant read.
 */
export const THEMES = ['light', 'dark', 'system'] as const;
export type Theme = (typeof THEMES)[number];
export type ResolvedTheme = Exclude<Theme, 'system'>;

/**
 * Where the choice is kept: a convenience only, so every read and write tolerates blocked storage. The value is
 * `light`, `dark` or `system`, nothing personal (the lint rule guards tokens and personal data).
 */
export const THEME_STORAGE_KEY = 'regivolley.theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function savedTheme(): Theme {
  try {
    // eslint-disable-next-line no-restricted-properties -- a theme name, not personal data (see THEME_STORAGE_KEY)
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(value) ? value : 'system';
  } catch {
    return 'system';
  }
}

export function saveTheme(theme: Theme): void {
  try {
    // eslint-disable-next-line no-restricted-properties -- a theme name, not personal data (see THEME_STORAGE_KEY)
    if (theme === 'system') window.localStorage.removeItem(THEME_STORAGE_KEY);
    // eslint-disable-next-line no-restricted-properties -- a theme name, not personal data (see THEME_STORAGE_KEY)
    else window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Private mode or blocked storage: the choice lasts until the page is closed.
  }
}

/** The operating system's preference, watched live; `undefined` where the browser cannot tell (jsdom). */
export function systemDarkQuery(): MediaQueryList | undefined {
  return typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : undefined;
}

export function resolveTheme(theme: Theme): ResolvedTheme {
  if (theme !== 'system') return theme;
  return systemDarkQuery()?.matches ? 'dark' : 'light';
}

/** Paints the page in `theme`: sets `data-theme` on `<html>`, which switches every token at once. */
export function applyTheme(theme: Theme): ResolvedTheme {
  const resolved = resolveTheme(theme);
  document.documentElement.dataset.theme = resolved;
  return resolved;
}
