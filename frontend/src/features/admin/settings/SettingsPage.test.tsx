import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { meAs, signedIn } from '@/test/fixtures';
import { apiError, recorder } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

const URL_ = '/api/v1/association';

const settings = (overrides: Record<string, unknown> = {}) => ({
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Lisbon Spikers',
  shortName: 'lisbon-spikers',
  locality: 'Lisbon',
  contactEmail: 'info@spikers.example',
  bookingWindowDays: 7,
  freeCancellationHours: 6,
  noShowLimit: 3,
  sessionGenerationWeeks: 4,
  ...overrides,
});

function serveSettings(answer?: (body: Record<string, unknown>) => Response) {
  const state = { current: settings() };
  const { seen, record } = recorder();
  server.use(
    signedIn,
    meAs('MEMBER', 'ADMIN'),
    http.get(URL_, () => HttpResponse.json(state.current)),
    http.put(URL_, async ({ request }) => {
      await record(request);
      const body = (await request.json()) as Record<string, unknown>;
      if (answer) return answer(body);
      state.current = settings(body);
      return HttpResponse.json(state.current);
    }),
  );
  return { state, seen };
}

async function openSettings(answer?: (body: Record<string, unknown>) => Response) {
  const served = serveSettings(answer);
  const rendered = renderApp('/admin/settings');
  await screen.findByRole('button', { name: 'Save settings' });
  return { ...rendered, ...served };
}

describe('the association settings', () => {
  it('shows the details, the fixed public address and every rule', async () => {
    // Arrange / Act
    await openSettings();

    // Assert
    expect(
      screen.getByRole('heading', { level: 1, name: 'Association settings' }),
    ).toBeInTheDocument();
    expect(screen.getByText('/a/lisbon-spikers')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Lisbon Spikers');
    expect(screen.getByLabelText('NIF')).toHaveValue('');
    expect(screen.getByLabelText('Contact email')).toHaveValue('info@spikers.example');
    expect(screen.getByLabelText('Bookings open (days before)')).toHaveValue(7);
    expect(screen.getByLabelText('Free cancellation (hours before)')).toHaveValue(6);
    expect(screen.getByLabelText('No-show warning (per month)')).toHaveValue(3);
    expect(screen.getByLabelText('Sessions created (weeks ahead)')).toHaveValue(4);
  });

  it('sends every value as typed, leaves out an empty NIF and says the rules apply from now on', async () => {
    // Arrange
    const { user, seen } = await openSettings();

    // Act
    const window = screen.getByLabelText('Bookings open (days before)');
    await user.clear(window);
    await user.type(window, '10');
    const cancellation = screen.getByLabelText('Free cancellation (hours before)');
    await user.clear(cancellation);
    await user.type(cancellation, '0');
    await user.click(screen.getByRole('button', { name: 'Save settings' }));

    // Assert
    expect(await screen.findByRole('status')).toHaveTextContent(
      'The settings were saved. The new rules apply from now on.',
    );
    expect(JSON.parse(seen[0]?.body ?? '')).toEqual({
      name: 'Lisbon Spikers',
      locality: 'Lisbon',
      contactEmail: 'info@spikers.example',
      bookingWindowDays: 10,
      freeCancellationHours: 0,
      noShowLimit: 3,
      sessionGenerationWeeks: 4,
    });
  });

  it('checks the numbers against the limits before sending anything', async () => {
    // Arrange
    const { user, seen } = await openSettings();
    const weeks = screen.getByLabelText('Sessions created (weeks ahead)');

    // Act
    await user.clear(weeks);
    await user.type(weeks, '13');
    await user.click(screen.getByRole('button', { name: 'Save settings' }));

    // Assert
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter a whole number from 1 to 12.',
    );
    expect(weeks).toHaveAttribute('aria-invalid', 'true');
    expect(seen).toHaveLength(0);
  });

  it('shows a refusal of the API on the field it names', async () => {
    // Arrange
    const { user } = await openSettings(() =>
      apiError(422, 'INVALID_FIELD', 'The NIF is not valid', { fields: ['NIF'] }),
    );
    await user.type(screen.getByLabelText('NIF'), '123456780');

    // Act
    await user.click(screen.getByRole('button', { name: 'Save settings' }));

    // Assert
    const nif = screen.getByLabelText('NIF');
    expect(await screen.findByRole('alert')).toHaveTextContent('The NIF is not valid');
    expect(nif).toHaveAttribute('aria-invalid', 'true');
    expect(nif).toHaveAccessibleDescription(/The NIF is not valid/);
  });

  it('answers a member who is not an administrator with the 403 of the API', async () => {
    // Arrange
    server.use(
      signedIn,
      http.get(URL_, () => apiError(403, 'FORBIDDEN', 'Forbidden')),
    );

    // Act
    renderApp('/admin/settings');

    // Assert
    expect(await screen.findByText('Administration is for administrators.')).toBeInTheDocument();
  });
});
