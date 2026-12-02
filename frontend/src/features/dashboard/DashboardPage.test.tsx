import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bookable, meAs, planHandler, signedIn, subscription } from '@/test/fixtures';
import { apiError } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

beforeEach(() => {
  // Wednesday 15/07/2026, 11:00 in Lisbon: this week's Monday is 13 July, next week's 20 July.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-07-15T10:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

/** The week endpoint, answering `weeks[weekOf]` and nothing for any other week. */
function serveWeeks(weeks: Record<string, ReturnType<typeof bookable>[]>) {
  server.use(
    signedIn,
    http.get('/api/v1/sessions', ({ request }) =>
      HttpResponse.json(weeks[new URL(request.url).searchParams.get('weekOf') ?? ''] ?? []),
    ),
  );
}

const shortcutsOf = (group: string) =>
  within(screen.getByRole('region', { name: group }))
    .getAllByRole('link')
    .map((link) => link.getAttribute('href'));

describe('the home dashboard', () => {
  it('greets the member and shows their next booked session, linked to its details', async () => {
    // Arrange: a session already over this week, a free one, and a booking next week
    serveWeeks({
      '2026-07-13': [
        bookable({
          sessionId: 'past',
          startsAt: '2026-07-13T19:30:00Z',
          endsAt: '2026-07-13T21:00:00Z',
          myBookingStatus: 'CONFIRMED',
          myBookingId: 'b1',
        }),
        bookable({ sessionId: 'free' }),
      ],
      '2026-07-20': [
        bookable({
          sessionId: 'next',
          groupName: 'Monday evening',
          venueName: 'Pavilhão Central',
          startsAt: '2026-07-20T19:30:00Z',
          endsAt: '2026-07-20T21:00:00Z',
          myBookingStatus: 'CONFIRMED',
          myBookingId: 'b2',
        }),
      ],
    });

    // Act
    renderApp('/');

    // Assert
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Hello, Ana' }),
    ).toBeInTheDocument();
    const next = await screen.findByRole('region', { name: 'Next up' });
    expect(await within(next).findByText('Monday evening')).toBeInTheDocument();
    expect(within(next).getByText('Monday 20/07/2026')).toBeInTheDocument();
    expect(within(next).getByText('20:30 – 22:00')).toBeInTheDocument();
    expect(within(next).getByText('Pavilhão Central')).toBeInTheDocument();
    expect(within(next).getByRole('link', { name: 'Open the session' })).toHaveAttribute(
      'href',
      '/sessions/next',
    );
  });

  it('offers to book when nothing is booked for the next two weeks', async () => {
    // Arrange
    serveWeeks({ '2026-07-13': [bookable()] });

    // Act
    renderApp('/');

    // Assert
    expect(
      await screen.findByText('You have no session booked for the next two weeks.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Book a session' })).toHaveAttribute(
      'href',
      '/sessions',
    );
  });

  it('says what is left on the current plan, and when the payment is overdue', async () => {
    // Arrange
    serveWeeks({});
    server.use(planHandler([subscription({ remaining: 3, paymentStatus: 'OVERDUE' })]));

    // Act
    renderApp('/');

    // Assert
    const plan = await screen.findByRole('region', { name: 'Your plan' });
    expect(await within(plan).findByText('Pack of 10')).toBeInTheDocument();
    expect(within(plan).getByText('3 credits left')).toBeInTheDocument();
    expect(within(plan).getByText('Overdue')).toBeInTheDocument();
    expect(within(plan).getByRole('link', { name: 'See my plan' })).toHaveAttribute(
      'href',
      '/me/plan',
    );
  });

  it('shows the error with a way to try again when a week cannot be read', async () => {
    // Arrange
    server.use(
      signedIn,
      http.get('/api/v1/sessions', () => apiError(500, 'INTERNAL_ERROR', 'boom')),
    );

    // Act
    renderApp('/');

    // Assert
    const next = await screen.findByRole('region', { name: 'Next up' });
    expect(await within(next).findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('gives a plain member the member shortcuts only', async () => {
    // Arrange: the default /me is a plain member
    serveWeeks({});

    // Act
    renderApp('/');
    await screen.findByRole('region', { name: 'For you' });

    // Assert
    expect(shortcutsOf('For you')).toEqual([
      '/sessions',
      '/me/plan',
      '/me/history',
      '/events',
      '/account',
    ]);
    expect(screen.queryByRole('region', { name: 'Coaching' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Administration' })).not.toBeInTheDocument();
  });

  it('adds Coaching for a coach', async () => {
    // Arrange
    serveWeeks({});
    server.use(meAs('MEMBER', 'COACH'));

    // Act
    renderApp('/');

    // Assert
    expect(await screen.findByRole('region', { name: 'Coaching' })).toBeInTheDocument();
    expect(shortcutsOf('Coaching')).toEqual(['/coaching']);
    expect(screen.queryByRole('region', { name: 'Administration' })).not.toBeInTheDocument();
  });

  it('adds Coaching and the main admin screens for an administrator, with a link to all of them', async () => {
    // Arrange
    serveWeeks({});
    server.use(meAs('MEMBER', 'ADMIN'));

    // Act
    renderApp('/');

    // Assert
    expect(await screen.findByRole('region', { name: 'Administration' })).toBeInTheDocument();
    expect(shortcutsOf('Coaching')).toEqual(['/coaching']);
    expect(shortcutsOf('Administration')).toEqual([
      '/admin',
      '/admin/join-requests',
      '/admin/members',
      '/admin/payments',
      '/admin/events',
    ]);
  });

  it('reads in Portuguese when the app is in Portuguese', async () => {
    // Arrange
    serveWeeks({});
    const { user } = renderApp('/');
    await screen.findByRole('heading', { level: 1, name: 'Hello, Ana' });

    // Act
    await user.click(screen.getByRole('button', { name: 'Mudar para português' }));

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Para si' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('the top bar', () => {
  it('holds the language switch and the theme choice, not the footer', async () => {
    // Arrange
    serveWeeks({});

    // Act
    renderApp('/');
    await screen.findByRole('heading', { level: 1, name: 'Hello, Ana' });

    // Assert
    const banner = screen.getByRole('banner');
    expect(
      within(banner).getByRole('button', { name: 'Mudar para português' }),
    ).toBeInTheDocument();
    expect(within(banner).getByRole('group', { name: 'Theme' })).toBeInTheDocument();
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).queryByRole('group', { name: 'Theme' })).not.toBeInTheDocument();
  });
});
