import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { refreshRejected } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';
import { saveTheme, savedTheme, THEME_STORAGE_KEY } from './theme';

describe('ThemeSwitch', () => {
  afterEach(() => {
    saveTheme('system');
    delete document.documentElement.dataset.theme;
  });

  it('starts on the system theme and paints the page light where the system says nothing', async () => {
    // Arrange
    server.use(refreshRejected);

    // Act
    renderApp('/login');
    await screen.findByRole('heading', { name: 'Sign in' });

    // Assert
    expect(screen.getByRole('button', { name: 'System' })).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('switches to dark and back to light, remembering the choice', async () => {
    // Arrange
    server.use(refreshRejected);
    const { user } = renderApp('/login');
    await screen.findByRole('heading', { name: 'Sign in' });

    // Act
    await user.click(screen.getByRole('button', { name: 'Dark' }));

    // Assert
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
    expect(savedTheme()).toBe('dark');

    // Act
    await user.click(screen.getByRole('button', { name: 'Light' }));

    // Assert
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(savedTheme()).toBe('light');
  });

  it('forgets the saved choice when going back to the system theme', async () => {
    // Arrange
    saveTheme('dark');
    server.use(refreshRejected);
    const { user } = renderApp('/login');
    await screen.findByRole('heading', { name: 'Sign in' });
    expect(document.documentElement.dataset.theme).toBe('dark');

    // Act
    await user.click(screen.getByRole('button', { name: 'System' }));

    // Assert
    // eslint-disable-next-line no-restricted-properties -- reads the theme key only
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
