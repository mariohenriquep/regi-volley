import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { refreshRejected, tokenResponse } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

describe('LandingPage', () => {
  it('greets an anonymous visitor of the home page with the landing page', async () => {
    // Arrange
    server.use(refreshRejected);

    // Act
    const { router } = renderApp('/');

    // Assert
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Every training session, booked in a tap.',
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/welcome');
    expect(document.title).toBe('Welcome · RegiVolley');
  });

  it('leads to sign-in and to registering an association', async () => {
    // Arrange
    server.use(refreshRejected);
    const { user, router } = renderApp('/welcome');
    const hero = await screen.findByRole('region', {
      name: 'Every training session, booked in a tap.',
    });

    // Act
    await user.click(within(hero).getByRole('link', { name: 'Sign in' }));

    // Assert
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(within(hero).getByRole('link', { name: 'Register your association' })).toHaveAttribute(
      'href',
      '/register',
    );
  });

  it('is shown in Portuguese when that is the language', async () => {
    // Arrange
    server.use(refreshRejected);
    const { user } = renderApp('/welcome');
    await screen.findByRole('heading', { level: 1 });

    // Act
    await user.click(screen.getByRole('button', { name: 'Mudar para português' }));

    // Assert
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Cada treino, marcado num toque.' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Entrar' }).length).toBeGreaterThan(0);
  });

  it('sends a signed-in user home', async () => {
    // Arrange
    server.use(
      http.post('/api/v1/auth/refresh', () => tokenResponse('restored')),
      http.get('/api/v1/sessions', () => HttpResponse.json([])),
    );

    // Act
    const { router } = renderApp('/welcome');

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });
});
