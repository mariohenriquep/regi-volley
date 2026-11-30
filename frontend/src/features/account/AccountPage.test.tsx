import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { signedIn } from '@/test/fixtures';
import { apiError, recorder, tokenResponse } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

const PROFILE_URL = '/api/v1/me/profile';
const PASSWORD_URL = '/api/v1/auth/password-change';
const profile = { name: 'Ana Silva', email: 'ana@example.com', phone: '912345678' };

async function openAccount() {
  server.use(
    signedIn,
    http.get(PROFILE_URL, () => HttpResponse.json(profile)),
  );
  const rendered = renderApp('/account');
  await screen.findByRole('heading', { level: 1, name: 'My account' });
  const details = await screen.findByRole('region', { name: 'Details' });
  const password = screen.getByRole('region', { name: 'Password' });
  return { ...rendered, details, password };
}

describe('my details', () => {
  it('shows the name, phone and the email used to sign in', async () => {
    // Arrange / Act
    const { details } = await openAccount();

    // Assert
    expect(within(details).getByLabelText('Name')).toHaveValue('Ana Silva');
    expect(within(details).getByLabelText('Phone')).toHaveValue('912345678');
    expect(details).toHaveTextContent('ana@example.com');
    expect(details).toHaveTextContent('Ask your association to change it.');
    expect(within(details).queryByLabelText('Email')).not.toBeInTheDocument();
  });

  it('saves the new name and phone and says so', async () => {
    // Arrange
    const { user, details } = await openAccount();
    const { seen, record } = recorder();
    server.use(
      http.put(PROFILE_URL, async ({ request }) => {
        await record(request);
        return HttpResponse.json({ ...profile, name: 'Ana Maria Silva', phone: '934567890' });
      }),
    );
    const name = within(details).getByLabelText('Name');
    const phone = within(details).getByLabelText('Phone');

    // Act
    await user.clear(name);
    await user.type(name, ' Ana Maria Silva ');
    await user.clear(phone);
    await user.type(phone, '934 567 890');
    await user.click(within(details).getByRole('button', { name: 'Save details' }));

    // Assert
    expect(await within(details).findByText('Your details were saved.')).toBeInTheDocument();
    expect(JSON.parse(seen[0]?.body ?? '')).toEqual({
      name: 'Ana Maria Silva',
      phone: '934 567 890',
    });
    expect(phone).toHaveValue('934567890');
  });

  it('asks for a name before sending anything', async () => {
    // Arrange
    const { user, details } = await openAccount();
    const { seen, record } = recorder();
    server.use(
      http.put(PROFILE_URL, async ({ request }) => {
        await record(request);
        return HttpResponse.json(profile);
      }),
    );

    // Act
    await user.clear(within(details).getByLabelText('Name'));
    await user.click(within(details).getByRole('button', { name: 'Save details' }));

    // Assert
    expect(await within(details).findByRole('alert')).toHaveTextContent('Enter your name');
    expect(seen).toHaveLength(0);
  });

  it('shows the API refusal of a phone number on the phone field', async () => {
    // Arrange
    const { user, details } = await openAccount();
    server.use(
      http.put(PROFILE_URL, () =>
        apiError(422, 'INVALID_FIELD', 'The phone number is not valid', { fields: ['phone'] }),
      ),
    );

    // Act
    await user.click(within(details).getByRole('button', { name: 'Save details' }));

    // Assert
    expect(await within(details).findByRole('alert')).toHaveTextContent(
      'The phone number is not valid',
    );
    expect(within(details).getByLabelText('Phone')).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('changing the password', () => {
  async function fill(
    user: Awaited<ReturnType<typeof openAccount>>['user'],
    password: HTMLElement,
    values: { current: string; next: string; confirm: string },
  ) {
    await user.type(within(password).getByLabelText('Current password'), values.current);
    await user.type(within(password).getByLabelText('New password'), values.next);
    await user.type(within(password).getByLabelText('Confirm new password'), values.confirm);
    await user.click(within(password).getByRole('button', { name: 'Change password' }));
  }

  it('sends the current and new password, keeps this device signed in and uses the new token', async () => {
    // Arrange
    const { user, password } = await openAccount();
    const changes = recorder();
    const saves = recorder();
    server.use(
      http.post(PASSWORD_URL, async ({ request }) => {
        await changes.record(request);
        return tokenResponse('after-change');
      }),
      http.put(PROFILE_URL, async ({ request }) => {
        await saves.record(request);
        return HttpResponse.json(profile);
      }),
    );

    // Act
    await fill(user, password, {
      current: 'a long passphrase',
      next: 'a brand new passphrase',
      confirm: 'a brand new passphrase',
    });
    await within(password).findByText('Your password was changed. Other devices were signed out.');
    await user.click(screen.getByRole('button', { name: 'Save details' }));

    // Assert
    expect(JSON.parse(changes.seen[0]?.body ?? '')).toEqual({
      currentPassword: 'a long passphrase',
      newPassword: 'a brand new passphrase',
    });
    expect(within(password).getByLabelText('Current password')).toHaveValue('');
    await waitFor(() => {
      expect(saves.seen[0]?.authorization).toBe('Bearer after-change');
    });
  });

  it('refuses a confirmation that does not match before sending anything', async () => {
    // Arrange
    const { user, password } = await openAccount();
    const { seen, record } = recorder();
    server.use(
      http.post(PASSWORD_URL, async ({ request }) => {
        await record(request);
        return tokenResponse('x');
      }),
    );

    // Act
    await fill(user, password, {
      current: 'a long passphrase',
      next: 'a brand new passphrase',
      confirm: 'a different passphrase',
    });

    // Assert
    expect(await within(password).findByRole('alert')).toHaveTextContent(
      'The passwords do not match',
    );
    expect(seen).toHaveLength(0);
  });

  it('shows a wrong current password on that field and stays signed in', async () => {
    // Arrange
    const { user, password } = await openAccount();
    server.use(
      http.post(PASSWORD_URL, () =>
        apiError(422, 'INVALID_FIELD', 'The current password is not correct', {
          fields: ['currentPassword'],
        }),
      ),
    );

    // Act
    await fill(user, password, {
      current: 'wrong',
      next: 'a brand new passphrase',
      confirm: 'a brand new passphrase',
    });

    // Assert
    expect(await within(password).findByRole('alert')).toHaveTextContent(
      'The current password is not correct',
    );
    expect(within(password).getByLabelText('Current password')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.getByRole('heading', { level: 1, name: 'My account' })).toBeInTheDocument();
  });

  it('shows a weak new password on the new password field', async () => {
    // Arrange
    const { user, password } = await openAccount();
    server.use(
      http.post(PASSWORD_URL, () =>
        apiError(422, 'INVALID_FIELD', 'This password is too common, choose another one', {
          fields: ['newPassword'],
        }),
      ),
    );

    // Act
    await fill(user, password, {
      current: 'a long passphrase',
      next: 'password123',
      confirm: 'password123',
    });

    // Assert
    expect(await within(password).findByRole('alert')).toHaveTextContent('too common');
    expect(within(password).getByLabelText('New password')).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('my data', () => {
  it('downloads the file the API makes, with the bearer token', async () => {
    // Arrange
    const { user } = await openAccount();
    const { seen, record } = recorder();
    server.use(
      http.get('/api/v1/me/data-export', async ({ request }) => {
        await record(request);
        return HttpResponse.json({ profile: { name: 'Ana Silva' } });
      }),
    );
    const createObjectURL = vi.fn(() => 'blob:data');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    // Act
    await user.click(screen.getByRole('button', { name: 'Download my data' }));

    // Assert
    await waitFor(() => {
      expect(click).toHaveBeenCalledOnce();
    });
    expect(seen[0]?.authorization).toBe('Bearer test-member-token-fixture');
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe('regivolley-my-data.json');
    await waitFor(() => {
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:data');
    });
  });

  it('shows why the file could not be made', async () => {
    // Arrange
    const { user } = await openAccount();
    server.use(http.get('/api/v1/me/data-export', () => apiError(500, 'INTERNAL_ERROR', 'boom')));

    // Act
    await user.click(screen.getByRole('button', { name: 'Download my data' }));

    // Assert
    expect(
      await within(screen.getByRole('region', { name: 'Your data' })).findByRole('alert'),
    ).toHaveTextContent('Something went wrong');
  });
});
