import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { components } from '@/api/schema.gen';
import { bookable, SESSION_ID, signedIn } from '@/test/fixtures';
import { apiError, recorder } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

type Details = components['schemas']['SessionDetailsResponse'];

beforeEach(() => {
  // Monday 13/07/2026, 11:00 in Lisbon
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-07-13T10:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

const detailsUrl = `/api/v1/sessions/${SESSION_ID}`;
const noteUrl = `${detailsUrl}/note`;
const page = `/sessions/${SESSION_ID}`;

/** Tuesday 14 July 2026, 20:30-22:00 in Lisbon. */
function details(overrides: Partial<Details> = {}): Details {
  return {
    sessionId: SESSION_ID,
    groupName: 'Tuesday evening',
    venueName: 'Pavilhão Central',
    startsAt: '2026-07-14T19:30:00Z',
    endsAt: '2026-07-14T21:00:00Z',
    status: 'SCHEDULED',
    capacity: 12,
    seatsTaken: 3,
    waitlistSize: 1,
    coachName: 'Rita Moreira',
    attendees: [
      { name: 'Ana S.', you: false },
      { name: 'Bruno C.', you: true },
      { name: 'Carla D.', you: false },
    ],
    myBookingStatus: 'CONFIRMED',
    canEditNote: false,
    ...overrides,
  };
}

function serve(initial: Details) {
  const state = { details: initial };
  server.use(
    signedIn,
    http.get(detailsUrl, () => HttpResponse.json(state.details)),
  );
  return state;
}

describe('the session detail', () => {
  it('shows when and where, the coach, the seats and who is coming, with the member marked', async () => {
    // Arrange
    serve(details());

    // Act
    renderApp(page);

    // Assert
    expect(await screen.findByRole('heading', { name: 'Tuesday evening' })).toBeInTheDocument();
    expect(screen.getByText('Tuesday 14/07/2026, 20:30 – 22:00')).toBeInTheDocument();
    expect(screen.getByText('Pavilhão Central')).toBeInTheDocument();
    expect(screen.getByText('Rita Moreira')).toBeInTheDocument();
    expect(screen.getByText('3 of 12 seats taken')).toBeInTheDocument();
    expect(screen.getByText('1 person on the waitlist')).toBeInTheDocument();
    expect(screen.getByText('You are booked for this session.')).toBeInTheDocument();
    const coming = screen.getByRole('list', { name: 'Who is coming' });
    const rows = within(coming).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual(['ASAna S.', 'BCBruno C.you', 'CDCarla D.']);
    expect(screen.getByRole('link', { name: 'Back to sessions' })).toHaveAttribute(
      'href',
      '/sessions?week=2026-07-13',
    );
  });

  it('shows the coach’s message with who wrote it and when, and no way to change it for a member', async () => {
    // Arrange
    serve(
      details({
        note: {
          text: 'Bring the white shirt',
          authorName: 'Rita Moreira',
          updatedAt: '2026-07-12T18:15:00Z',
        },
      }),
    );

    // Act
    renderApp(page);

    // Assert
    expect(await screen.findByText('Bring the white shirt')).toBeInTheDocument();
    expect(screen.getByText('Rita Moreira · Sun 12/07/2026, 19:15')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit message' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add a message' })).not.toBeInTheDocument();
  });

  it('says when nobody has booked and hides the message section for a member when there is none', async () => {
    // Arrange
    serve(details({ attendees: [], seatsTaken: 0, waitlistSize: 0, myBookingStatus: undefined }));

    // Act
    renderApp(page);

    // Assert
    expect(await screen.findByText('Nobody has booked yet.')).toBeInTheDocument();
    expect(screen.queryByText('Message from the coach')).not.toBeInTheDocument();
  });

  it('shows the API’s refusal when the member may not see the session', async () => {
    // Arrange
    server.use(
      signedIn,
      http.get(detailsUrl, () =>
        apiError(403, 'NOT_ALLOWED', 'You are not allowed to see this session'),
      ),
    );

    // Act
    renderApp(page);

    // Assert
    expect(await screen.findByText(/not allowed to see this session/)).toBeInTheDocument();
  });

  it('is linked from the week card', async () => {
    // Arrange
    server.use(
      signedIn,
      http.get('/api/v1/sessions', () => HttpResponse.json([bookable()])),
      http.get(detailsUrl, () => HttpResponse.json(details())),
    );
    const { user } = renderApp('/sessions');

    // Act
    await user.click(await screen.findByRole('link', { name: /^Details/ }));

    // Assert
    expect(await screen.findByText('Rita Moreira')).toBeInTheDocument();
  });
});

describe('the coach’s message, for staff', () => {
  it('adds a message, trimmed, and shows it after the API answered', async () => {
    // Arrange
    const state = serve(details({ canEditNote: true }));
    const sent = recorder();
    server.use(
      http.put(noteUrl, async ({ request }) => {
        await sent.record(request);
        const note = {
          text: 'Bring water',
          authorName: 'Rita Moreira',
          updatedAt: '2026-07-13T10:00:00Z',
        };
        state.details = { ...state.details, note };
        return HttpResponse.json(note);
      }),
    );
    const { user } = renderApp(page);

    // Act
    await user.click(await screen.findByRole('button', { name: 'Add a message' }));
    await user.type(screen.getByLabelText('Message for the people coming'), '  Bring water  ');
    await user.click(screen.getByRole('button', { name: 'Save message' }));

    // Assert
    expect(await screen.findByText('Message saved.')).toBeInTheDocument();
    expect(await screen.findByText('Bring water')).toBeInTheDocument();
    expect(sent.seen.map(({ body }) => JSON.parse(body) as unknown)).toEqual([
      { text: 'Bring water' },
    ]);
  });

  it('asks for the text before sending an empty message', async () => {
    // Arrange
    serve(details({ canEditNote: true }));
    const sent = recorder();
    server.use(
      http.put(noteUrl, async ({ request }) => {
        await sent.record(request);
        return HttpResponse.json({});
      }),
    );
    const { user } = renderApp(page);

    // Act
    await user.click(await screen.findByRole('button', { name: 'Add a message' }));
    await user.type(screen.getByLabelText('Message for the people coming'), '   ');
    await user.click(screen.getByRole('button', { name: 'Save message' }));

    // Assert
    expect(await screen.findByText('Write the message, or cancel.')).toBeInTheDocument();
    expect(sent.seen).toEqual([]);
  });

  it('shows a refusal from the API on the field', async () => {
    // Arrange
    serve(details({ canEditNote: true }));
    server.use(
      http.put(noteUrl, () =>
        apiError(422, 'INVALID_FIELD', 'The note must have at most 1000 characters', {
          fields: ['note'],
        }),
      ),
    );
    const { user } = renderApp(page);

    // Act
    await user.click(await screen.findByRole('button', { name: 'Add a message' }));
    await user.type(screen.getByLabelText('Message for the people coming'), 'Too long');
    await user.click(screen.getByRole('button', { name: 'Save message' }));

    // Assert
    expect(
      await screen.findByText('The note must have at most 1000 characters'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Message for the people coming')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('edits the message starting from its text and removes it', async () => {
    // Arrange
    const state = serve(
      details({
        canEditNote: true,
        note: { text: 'Old text', authorName: 'Rita Moreira', updatedAt: '2026-07-12T18:15:00Z' },
      }),
    );
    const removed = recorder();
    server.use(
      http.delete(noteUrl, async ({ request }) => {
        await removed.record(request);
        state.details = { ...state.details, note: undefined };
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderApp(page);

    // Act
    await user.click(await screen.findByRole('button', { name: 'Edit message' }));
    const field = screen.getByLabelText('Message for the people coming');
    const startedWith = (field as HTMLTextAreaElement).value;
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Remove message' }));

    // Assert
    expect(startedWith).toBe('Old text');
    expect(await screen.findByText('Message removed.')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('No message for this session.')).toBeInTheDocument();
    });
    expect(removed.seen.map(({ method }) => method)).toEqual(['DELETE']);
  });
});
