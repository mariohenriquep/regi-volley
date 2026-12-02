import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveTheme, savedTheme, THEME_STORAGE_KEY } from './theme';

describe('theme', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    // eslint-disable-next-line no-restricted-properties -- clears the theme key only
    window.localStorage.removeItem(THEME_STORAGE_KEY);
  });

  it('follows a dark operating system when the choice is System', () => {
    // Arrange
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('dark') }));

    // Act
    const resolved = resolveTheme('system');

    // Assert
    expect(resolved).toBe('dark');
  });

  it('keeps an explicit choice whatever the operating system says', () => {
    // Arrange
    vi.stubGlobal('matchMedia', () => ({ matches: true }));

    // Act
    const resolved = resolveTheme('light');

    // Assert
    expect(resolved).toBe('light');
  });

  it('ignores an unknown saved value', () => {
    // Arrange
    // eslint-disable-next-line no-restricted-properties -- writes the theme key only
    window.localStorage.setItem(THEME_STORAGE_KEY, 'sepia');

    // Act
    const theme = savedTheme();

    // Assert
    expect(theme).toBe('system');
  });
});
