import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { meAs, signedIn } from '@/test/fixtures';
import { apiError, recorder } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

const EVENTS_URL = '/api/v1/events';
const EVENT_ID = 'e0000000-0000-0000-0000-000000000001';

const upcoming = {
  id: EVENT_ID,
  title: 'Christmas cup',
  startsAt: '2026-12-12T10:00:00Z',
  endsAt: '2026-12-12T18:00:00Z',
  location: 'Pavilhão Central',
  district: 'LISBOA',
  districtName: 'Lisboa',
  description: 'Mixed teams.',
  registrationEmail: 'cup@example.org',
  status: 'PUBLISHED',
};
const past = {
  ...upcoming,
  id: 'e0000000-0000-0000-0000-000000000002',
  title: 'Summer party',
  startsAt: '2026-07-01T18:00:00Z',
  endsAt: '2026-07-01T22:00:00Z',
};

beforeEach(() => {
  // Wednesday 15 July 2026 in Lisbon.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-07-15T10:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

function serveEvents(rows: object[] = [upcoming, past]) {
  const state = { rows };
  const { seen, record } = recorder();
  server.use(
    signedIn,
    meAs('MEMBER', 'ADMIN'),
    http.get(EVENTS_URL, () => HttpResponse.json(state.rows)),
    http.post(EVENTS_URL, async ({ request }) => {
      await record(request);
      return HttpResponse.json({ ...upcoming, id: 'new' }, { status: 201 });
    }),
    http.put(`${EVENTS_URL}/:eventId`, async ({ request }) => {
      await record(request);
      return HttpResponse.json(upcoming);
    }),
    http.post(`${EVENTS_URL}/:eventId/cancellation`, async ({ request }) => {
      await record(request);
      state.rows = state.rows.map((row) =>
        (row as { id: string }).id === EVENT_ID ? { ...row, status: 'CANCELLED' } : row,
      );
      return HttpResponse.json({ ...upcoming, status: 'CANCELLED' });
    }),
  );
  return { seen, state };
}

async function openEvents(rows?: object[]) {
  const served = serveEvents(rows);
  const rendered = renderApp('/admin/events');
  await screen.findByRole('heading', { level: 1, name: 'Events' });
  return { ...rendered, ...served };
}

async function openPublish(rows?: object[]) {
  const opened = await openEvents(rows);
  await screen.findByRole('list', { name: 'Upcoming events' });
  await opened.user.click(screen.getByRole('button', { name: 'Publish event' }));
  const dialog = await screen.findByRole('dialog', { name: 'Publish an event' });
  return { ...opened, dialog };
}

describe('the events of the association', () => {
  it('lists upcoming events with their actions, then past ones without', async () => {
    // Arrange / Act
    await openEvents();

    // Assert
    const coming = await screen.findByRole('list', { name: 'Upcoming events' });
    const card = within(coming).getByRole('article', { name: 'Christmas cup' });
    expect(within(card).getByRole('button', { name: /^Edit/ })).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: /^Cancel event/ })).toBeInTheDocument();
    const gone = screen.getByRole('list', { name: 'Past events' });
    expect(within(gone).getByRole('article', { name: 'Summer party' })).toBeInTheDocument();
    expect(within(gone).queryByRole('button')).not.toBeInTheDocument();
  });

  it('says so when there are no events', async () => {
    // Arrange / Act
    await openEvents([]);

    // Assert
    expect(await screen.findByText('No events yet')).toBeInTheDocument();
  });

  it('is linked from the Admin home', async () => {
    // Arrange
    serveEvents();

    // Act
    renderApp('/admin');

    // Assert
    expect(await screen.findByRole('link', { name: /^Events/ })).toHaveAttribute(
      'href',
      '/admin/events',
    );
  });
});

describe('publishing an event', () => {
  it('sends what was typed, with a sign-up link, and says it was published', async () => {
    // Arrange
    const { user, dialog, seen } = await openPublish();

    // Act
    await user.type(within(dialog).getByLabelText('Title'), ' Christmas cup ');
    await user.type(within(dialog).getByLabelText('Date'), '2026-12-12');
    await user.type(within(dialog).getByLabelText('Start time'), '21:00');
    await user.type(within(dialog).getByLabelText('End time'), '02:00');
    await user.type(within(dialog).getByLabelText('Place'), 'Pavilhão Central');
    await user.selectOptions(within(dialog).getByLabelText('District'), 'LISBOA');
    await user.type(within(dialog).getByLabelText('Sign-up link'), 'https://example.org/cup');
    await user.click(within(dialog).getByRole('button', { name: 'Publish event' }));

    // Assert
    expect(await screen.findByRole('status')).toHaveTextContent('Christmas cup was published.');
    expect(JSON.parse(seen[0]?.body ?? '{}')).toEqual({
      title: 'Christmas cup',
      date: '2026-12-12',
      startTime: '21:00',
      endTime: '02:00',
      location: 'Pavilhão Central',
      district: 'LISBOA',
      registrationLink: 'https://example.org/cup',
    });
  });

  it('sends a sign-up email instead when that is chosen', async () => {
    // Arrange
    const { user, dialog, seen } = await openPublish();

    // Act
    await user.type(within(dialog).getByLabelText('Title'), 'Dinner');
    await user.type(within(dialog).getByLabelText('Date'), '2026-12-12');
    await user.type(within(dialog).getByLabelText('Start time'), '20:00');
    await user.type(within(dialog).getByLabelText('End time'), '23:00');
    await user.type(within(dialog).getByLabelText('Place'), 'Restaurante');
    await user.selectOptions(within(dialog).getByLabelText('District'), 'PORTO');
    await user.type(within(dialog).getByLabelText('Description (optional)'), 'Bring a friend.');
    await user.click(within(dialog).getByRole('radio', { name: 'By email' }));
    await user.type(within(dialog).getByLabelText('Sign-up email'), 'dinner@example.org');
    await user.click(within(dialog).getByRole('button', { name: 'Publish event' }));

    // Assert
    await waitFor(() => {
      expect(seen).toHaveLength(1);
    });
    const body = JSON.parse(seen[0]?.body ?? '{}') as Record<string, unknown>;
    expect(body.registrationEmail).toBe('dinner@example.org');
    expect(body.description).toBe('Bring a friend.');
    expect(body).not.toHaveProperty('registrationLink');
  });

  it('says what is missing before sending anything', async () => {
    // Arrange
    const { user, dialog, seen } = await openPublish();

    // Act
    await user.click(within(dialog).getByRole('button', { name: 'Publish event' }));

    // Assert
    expect(within(dialog).getByLabelText('Title')).toHaveAccessibleDescription(/Enter the title/);
    expect(within(dialog).getByLabelText('District')).toHaveAccessibleDescription(
      /Choose the district/,
    );
    expect(within(dialog).getByLabelText('Sign-up link')).toHaveAccessibleDescription(
      /Enter the sign-up link/,
    );
    expect(seen).toHaveLength(0);
  });

  it('puts the API refusal of the link on the link field', async () => {
    // Arrange
    const { user, dialog } = await openPublish();
    server.use(
      http.post(EVENTS_URL, () =>
        apiError(
          422,
          'INVALID_FIELD',
          'The registration link must be a web address starting with https://',
          {
            fields: ['registrationLink'],
          },
        ),
      ),
    );

    // Act
    await user.type(within(dialog).getByLabelText('Title'), 'Cup');
    await user.type(within(dialog).getByLabelText('Date'), '2026-12-12');
    await user.type(within(dialog).getByLabelText('Start time'), '10:00');
    await user.type(within(dialog).getByLabelText('End time'), '12:00');
    await user.type(within(dialog).getByLabelText('Place'), 'Hall');
    await user.selectOptions(within(dialog).getByLabelText('District'), 'FARO');
    await user.type(within(dialog).getByLabelText('Sign-up link'), 'example.org');
    await user.click(within(dialog).getByRole('button', { name: 'Publish event' }));

    // Assert
    const link = within(dialog).getByLabelText('Sign-up link');
    await waitFor(() => {
      expect(link).toBeInvalid();
    });
    expect(link).toHaveAccessibleDescription(/must be a web address/);
  });
});

describe('editing and cancelling an event', () => {
  it('starts from what the event says in Lisbon time and saves the change', async () => {
    // Arrange
    const { user, seen } = await openEvents();
    const card = await screen.findByRole('article', { name: 'Christmas cup' });

    // Act
    await user.click(within(card).getByRole('button', { name: /^Edit/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Christmas cup' });
    const title = within(dialog).getByLabelText('Title');

    // Assert
    expect(within(dialog).getByLabelText('Date')).toHaveValue('2026-12-12');
    expect(within(dialog).getByLabelText('Start time')).toHaveValue('10:00');
    expect(within(dialog).getByLabelText('District')).toHaveValue('LISBOA');
    expect(within(dialog).getByRole('radio', { name: 'By email' })).toBeChecked();
    expect(within(dialog).getByLabelText('Sign-up email')).toHaveValue('cup@example.org');

    // Act
    await user.clear(title);
    await user.type(title, 'Christmas cup 2026');
    await user.click(within(dialog).getByRole('button', { name: 'Save event' }));

    // Assert
    expect(await screen.findByRole('status')).toHaveTextContent('Christmas cup 2026 was saved.');
    expect(seen[0]).toMatchObject({ method: 'PUT', path: `${EVENTS_URL}/${EVENT_ID}` });
  });

  it('asks before cancelling, then shows the event as cancelled without actions', async () => {
    // Arrange
    const { user, seen } = await openEvents();
    const card = await screen.findByRole('article', { name: 'Christmas cup' });

    // Act
    await user.click(within(card).getByRole('button', { name: /^Cancel event/ }));
    const question = await screen.findByRole('alertdialog', { name: 'Cancel Christmas cup?' });
    await user.click(within(question).getByRole('button', { name: 'Cancel event' }));

    // Assert
    expect(await screen.findByRole('status')).toHaveTextContent('Christmas cup was cancelled.');
    expect(seen[0]).toMatchObject({
      method: 'POST',
      path: `${EVENTS_URL}/${EVENT_ID}/cancellation`,
    });
    await waitFor(() => {
      expect(screen.getByRole('article', { name: 'Christmas cup' })).toHaveTextContent('Cancelled');
    });
    expect(
      within(screen.getByRole('article', { name: 'Christmas cup' })).queryByRole('button'),
    ).not.toBeInTheDocument();
  });

  it('keeps the event when the question is not confirmed', async () => {
    // Arrange
    const { user, seen } = await openEvents();
    const card = await screen.findByRole('article', { name: 'Christmas cup' });

    // Act
    await user.click(within(card).getByRole('button', { name: /^Cancel event/ }));
    const question = await screen.findByRole('alertdialog');
    await user.click(within(question).getByRole('button', { name: 'Keep event' }));

    // Assert
    expect(seen).toHaveLength(0);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
