import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PLANS_URL,
  SUBSCRIPTION_ID,
  SUBSCRIPTIONS_URL,
  meAs,
  planEntry,
  signedIn,
  subscriptionEntry,
} from '@/test/fixtures';
import { apiError } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

type Entry = ReturnType<typeof subscriptionEntry>;

/** The lists by status, as the API answers them; `asked` holds the status of every list read. */
function serveLists(byStatus: Partial<Record<string, Entry[]>> = {}) {
  const asked: string[] = [];
  server.use(
    signedIn,
    meAs('MEMBER', 'ADMIN'),
    http.get(PLANS_URL, () => HttpResponse.json([planEntry()])),
    http.get(SUBSCRIPTIONS_URL, ({ request }) => {
      const status = new URL(request.url).searchParams.get('paymentStatus') ?? '';
      asked.push(status);
      return HttpResponse.json(byStatus[status] ?? []);
    }),
  );
  return asked;
}

async function openPayments(path = '/admin/payments', byStatus?: Partial<Record<string, Entry[]>>) {
  const asked = serveLists(byStatus ?? { PENDING: [subscriptionEntry()] });
  const rendered = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: 'Payments' });
  await waitFor(() => {
    expect(screen.queryByRole('status', { name: 'Loading subscriptions' })).not.toBeInTheDocument();
  });
  return { ...rendered, asked };
}

describe('the payments screen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists the pending subscriptions first, with member, plan, dates and price', async () => {
    // Arrange / Act
    const { asked } = await openPayments();

    // Assert
    expect(asked).toEqual(['PENDING']);
    expect(screen.getByLabelText('Payment status')).toHaveValue('PENDING');
    const row = screen.getByRole('link', { name: 'Ana Silva, Pack of 10' });
    expect(row).toHaveTextContent('Payment pending');
    expect(row).toHaveTextContent('1 November 2026 – 29 January 2027');
    expect(row).toHaveTextContent('Price €50.00');
    expect(row).toHaveAttribute('href', `/admin/subscriptions/${SUBSCRIPTION_ID}`);
  });

  it('reads the status from the address and writes a new choice there', async () => {
    // Arrange
    const { user, router, asked } = await openPayments('/admin/payments?status=OVERDUE', {
      OVERDUE: [subscriptionEntry({ paymentStatus: 'OVERDUE', memberName: 'Rui' })],
    });
    expect(screen.getByRole('list', { name: 'Overdue subscriptions' })).toHaveTextContent('Rui');

    // Act
    await user.selectOptions(screen.getByLabelText('Payment status'), 'Paid');

    // Assert
    expect(await screen.findByText('No paid subscriptions')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?status=PAID');
    expect(asked).toEqual(['OVERDUE', 'PAID']);
  });

  it('treats an unknown status in the address as pending', async () => {
    // Arrange / Act
    const { asked } = await openPayments('/admin/payments?status=constructor');

    // Assert
    expect(asked).toEqual(['PENDING']);
  });

  it('says so when nothing is pending', async () => {
    // Arrange / Act
    await openPayments('/admin/payments', {});

    // Assert
    expect(screen.getByText('Nothing pending')).toBeInTheDocument();
  });

  it('downloads the CSV of the status shown, with the session token', async () => {
    // Arrange
    const { user } = await openPayments();
    const seen: { status: string | null; authorization: string | null }[] = [];
    server.use(
      http.get(`${SUBSCRIPTIONS_URL}/export`, ({ request }) => {
        seen.push({
          status: new URL(request.url).searchParams.get('paymentStatus'),
          authorization: request.headers.get('Authorization'),
        });
        return new HttpResponse('﻿name,status\r\n', {
          headers: { 'Content-Type': 'text/csv;charset=UTF-8' },
        });
      }),
    );
    const createObjectURL = vi.fn(() => 'blob:csv');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    // Act
    await user.click(screen.getByRole('button', { name: 'Download CSV' }));

    // Assert
    await waitFor(() => {
      expect(click).toHaveBeenCalledOnce();
    });
    expect(seen).toEqual([
      { status: 'PENDING', authorization: 'Bearer test-member-token-fixture' },
    ]);
    expect(createObjectURL).toHaveBeenCalledOnce();
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe('subscriptions-pending.csv');
    await waitFor(() => {
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:csv');
    });
  });

  it('shows why the CSV could not be made', async () => {
    // Arrange
    const { user } = await openPayments();
    server.use(
      http.get(`${SUBSCRIPTIONS_URL}/export`, () => apiError(500, 'INTERNAL_ERROR', 'boom')),
    );

    // Act
    await user.click(screen.getByRole('button', { name: 'Download CSV' }));

    // Assert
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });

  it('answers a member who is not an administrator with the 403 of the API', async () => {
    // Arrange
    server.use(
      signedIn,
      http.get(SUBSCRIPTIONS_URL, () => apiError(403, 'FORBIDDEN', 'Forbidden')),
      http.get(PLANS_URL, () => apiError(403, 'FORBIDDEN', 'Forbidden')),
    );

    // Act
    renderApp('/admin/payments');

    // Assert
    expect(await screen.findByText('Administration is for administrators.')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).queryByRole('button')).not.toBeInTheDocument();
  });
});
