import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { refreshRejected } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';
import { savedLocale } from './locale';

describe('LanguageSwitch', () => {
  it('switches the whole app to Portuguese and back, and remembers the choice', async () => {
    // Arrange
    server.use(refreshRejected);
    const { user } = renderApp('/login');
    await screen.findByRole('heading', { name: 'Sign in' });

    // Act
    await user.click(screen.getByRole('button', { name: 'Mudar para português' }));

    // Assert
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByLabelText('Palavra-passe')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('pt-PT');
    expect(savedLocale()).toBe('pt');

    // Act
    await user.click(screen.getByRole('button', { name: 'Switch to English' }));

    // Assert
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(savedLocale()).toBe('en');
  });
});
