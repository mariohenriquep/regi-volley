import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { activateLocale } from '@/i18n';
import { apiError, refreshRejected } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

const EVENTS_URL = '/api/v1/public/events';

const cup = {
  id: 'e0000000-0000-0000-0000-000000000001',
  title: 'Christmas cup',
  startsAt: '2026-12-12T10:00:00Z',
  endsAt: '2026-12-12T18:00:00Z',
  location: 'Pavilhão Central',
  district: 'LISBOA',
  districtName: 'Lisboa',
  description: 'Mixed teams of six.',
  registrationLink: 'https://example.org/cup',
  status: 'PUBLISHED',
  associationName: 'Lisbon Spikers',
  associationShortName: 'lisbon-spikers',
};
const dinner = {
  ...cup,
  id: 'e0000000-0000-0000-0000-000000000002',
  title: 'Season dinner',
  district: 'PORTO',
  districtName: 'Porto',
  description: undefined,
  registrationLink: undefined,
  registrationEmail: 'dinner@example.org',
};

function serveEvents(rows: object[]) {
  const asked: URLSearchParams[] = [];
  server.use(
    refreshRejected,
    http.get(EVENTS_URL, ({ request }) => {
      asked.push(new URL(request.url).searchParams);
      return HttpResponse.json(rows);
    }),
  );
  return asked;
}

describe('the public list of events', () => {
  it('shows each event with its organiser, time, place and how to sign up, without signing in', async () => {
    // Arrange
    serveEvents([cup, dinner]);

    // Act
    renderApp('/events');

    // Assert
    const card = await screen.findByRole('article', { name: 'Christmas cup' });
    expect(card).toHaveTextContent('Sat 12/12/2026, 10:00 – 18:00');
    expect(card).toHaveTextContent('Pavilhão Central · Lisboa');
    expect(card).toHaveTextContent('Mixed teams of six.');
    expect(within(card).getByRole('link', { name: 'Lisbon Spikers' })).toHaveAttribute(
      'href',
      '/a/lisbon-spikers',
    );
    const signUp = within(card).getByRole('link', { name: /^Sign up.*Christmas cup/ });
    expect(signUp).toHaveAttribute('href', 'https://example.org/cup');
    expect(signUp).toHaveAttribute('target', '_blank');
    expect(signUp).toHaveAttribute('rel', expect.stringContaining('noopener'));
    const byEmail = screen.getByRole('article', { name: 'Season dinner' });
    expect(within(byEmail).getByRole('link', { name: /^Sign up by email/ })).toHaveAttribute(
      'href',
      'mailto:dinner@example.org',
    );
  });

  it('shows the list in Portuguese when that is the active language', async () => {
    // Arrange
    serveEvents([{ ...cup, endsAt: '2026-12-13T01:00:00Z' }]);
    activateLocale('pt');

    // Act
    renderApp('/events');

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Eventos' })).toBeInTheDocument();
    const card = await screen.findByRole('article', { name: 'Christmas cup' });
    expect(card).toHaveTextContent('sábado 12/12/2026, 10:00 – 01:00 (dia seguinte)');
    expect(card).toHaveTextContent('Organizado por Lisbon Spikers');
    expect(
      within(card).getByRole('link', { name: /^Inscrever-me em Christmas cup/ }),
    ).toBeVisible();
    expect(screen.getByText('As horas são de Lisboa.')).toBeInTheDocument();
  });

  it('marks a cancelled event and offers no sign-up', async () => {
    // Arrange
    serveEvents([{ ...cup, status: 'CANCELLED' }]);

    // Act
    renderApp('/events');

    // Assert
    const card = await screen.findByRole('article', { name: 'Christmas cup' });
    expect(card).toHaveTextContent('Cancelled');
    expect(within(card).queryByRole('link', { name: /^Sign up/ })).not.toBeInTheDocument();
  });

  it('asks the API with the district and days chosen, and keeps them in the address', async () => {
    // Arrange
    const asked = serveEvents([cup]);
    const { user } = renderApp('/events?district=PORTO&from=2026-12-01');
    await screen.findByRole('article', { name: 'Christmas cup' });

    // Act
    await user.selectOptions(screen.getByLabelText('District'), 'FARO');

    // Assert
    expect(asked[0]?.get('district')).toBe('PORTO');
    expect(asked[0]?.get('from')).toBe('2026-12-01');
    await waitFor(() => {
      expect(asked.at(-1)?.get('district')).toBe('FARO');
    });
    expect(screen.getByLabelText('From')).toHaveValue('01/12/2026');
  });

  it('ignores filters it cannot read', async () => {
    // Arrange
    const asked = serveEvents([]);

    // Act
    renderApp('/events?district=ATLANTIS&from=soon');

    // Assert
    expect(await screen.findByText('No events found')).toBeInTheDocument();
    expect([...(asked[0]?.keys() ?? [])]).toEqual([]);
  });

  it('shows why the list could not be read', async () => {
    // Arrange
    server.use(
      refreshRejected,
      http.get(EVENTS_URL, () => apiError(500, 'INTERNAL_ERROR', 'boom')),
    );

    // Act
    renderApp('/events');

    // Assert
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });

  it('is linked from the header for visitors', async () => {
    // Arrange
    serveEvents([]);

    // Act
    renderApp('/events');

    // Assert
    await screen.findByText('No events found');
    expect(
      screen.getAllByRole('link', { name: /events/i }).map((link) => link.getAttribute('href')),
    ).toContain('/events');
  });
});
