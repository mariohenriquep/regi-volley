import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import {
  PAYMENT_ID,
  SUBSCRIPTION_ID,
  SUBSCRIPTIONS_URL,
  ledgerAnswer,
  meAs,
  paymentLine,
  signedIn,
} from '@/test/fixtures';
import { apiError, recorder } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

const ledgerUrl = `${SUBSCRIPTIONS_URL}/${SUBSCRIPTION_ID}/payments`;
type Ledger = ReturnType<typeof ledgerAnswer>;

/** The ledger as the API keeps it; `state.ledger` is what the next read returns. */
function serveLedger(ledger: Ledger = ledgerAnswer()) {
  const state = { ledger };
  server.use(
    signedIn,
    meAs('MEMBER', 'ADMIN'),
    http.get(ledgerUrl, () => HttpResponse.json(state.ledger)),
  );
  return state;
}

async function openLedger(ledger?: Ledger, state?: unknown) {
  const served = serveLedger(ledger);
  const rendered = renderApp({ pathname: `/admin/subscriptions/${SUBSCRIPTION_ID}`, state });
  await screen.findByRole('region', { name: 'Balance' });
  return { ...rendered, state: served };
}

const fromMember = {
  memberName: 'Ana Silva',
  planName: 'Pack of 10',
  backTo: '/admin/members/c0000000-0000-0000-0000-000000000001',
  backLabel: 'Back to Ana Silva',
};

describe('a subscription’s payments', () => {
  it('shows the member, the plan, the balance and every line, with the way back it came from', async () => {
    // Arrange / Act
    await openLedger(
      ledgerAnswer({
        payments: [
          paymentLine(),
          paymentLine({ id: 'p2', amountCents: 1000, method: 'MB_WAY', paidOn: '2026-11-03' }),
          paymentLine({ id: 'r2', amountCents: 1000, reversalOf: 'p2', paidOn: '2026-11-04' }),
        ],
      }),
      fromMember,
    );

    // Assert
    expect(screen.getByRole('heading', { level: 1, name: 'Ana Silva' })).toBeInTheDocument();
    expect(screen.getByText('Pack of 10')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Ana Silva' })).toHaveAttribute(
      'href',
      fromMember.backTo,
    );
    const balance = screen.getByRole('region', { name: 'Balance' });
    expect(balance).toHaveTextContent('Price€50.00');
    expect(balance).toHaveTextContent('Paid€20.00');
    expect(balance).toHaveTextContent('Still due€30.00');
    expect(balance).toHaveTextContent('Payment pending');
    const first = screen.getByRole('article', { name: 'Payment of €20.00' });
    expect(first).toHaveTextContent('02/11/2026 · Cash');
    expect(first).toHaveTextContent('Recorded by Rui Costa on Mon 02/11/2026, 19:00');
    const reversed = screen.getByRole('article', { name: 'Payment of €10.00' });
    expect(reversed).toHaveTextContent('Reversed');
    expect(within(reversed).queryByRole('button')).not.toBeInTheDocument();
    const reversal = screen.getByRole('article', { name: 'Reversal of €10.00' });
    expect(reversal).toHaveTextContent('−€10.00');
    expect(within(reversal).queryByRole('button')).not.toBeInTheDocument();
    expect(
      within(first).getByRole('button', { name: 'Reverse the payment of €20.00' }),
    ).toBeInTheDocument();
  });

  it('goes back to the payments list when opened without a state', async () => {
    // Arrange / Act
    await openLedger();

    // Assert
    expect(screen.getByRole('heading', { level: 1, name: 'Subscription' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Payments' })).toHaveAttribute(
      'href',
      '/admin/payments',
    );
  });

  it('offers no payment when nothing is due, and no overdue marking unless pending', async () => {
    // Arrange / Act
    await openLedger(ledgerAnswer({ paymentStatus: 'PAID', paidCents: 5000, outstandingCents: 0 }));

    // Assert
    expect(screen.queryByRole('button', { name: 'Record payment' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark as overdue' })).not.toBeInTheDocument();
  });

  it('shows a subscription that does not exist as not found', async () => {
    // Arrange
    server.use(
      signedIn,
      http.get(ledgerUrl, () => apiError(404, 'NOT_FOUND', 'Not found')),
    );

    // Act
    renderApp(`/admin/subscriptions/${SUBSCRIPTION_ID}`);

    // Assert
    expect(await screen.findByText('This subscription was not found.')).toBeInTheDocument();
  });
});

describe('recording a payment', () => {
  it('starts at what is due, sends exact cents, the method and the day, and reports the new balance', async () => {
    // Arrange
    const { user, state } = await openLedger(undefined, fromMember);
    const { seen, record } = recorder();
    server.use(
      http.post(ledgerUrl, async ({ request }) => {
        await record(request);
        state.ledger = ledgerAnswer({
          paymentStatus: 'PAID',
          paidCents: 5000,
          outstandingCents: 0,
        });
        return HttpResponse.json(
          { paymentStatus: 'PAID', outstandingCents: 0, payment: { id: 'p9' } },
          { status: 201 },
        );
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Record payment' }));
    const dialog = await screen.findByRole('dialog', { name: 'Record a payment' });
    expect(dialog).toHaveTextContent('€30.00 is still due.');
    expect(within(dialog).getByLabelText('Amount (€)')).toHaveValue('30.00');

    // Act
    await user.selectOptions(within(dialog).getByLabelText('Method'), 'MB WAY');
    const day = within(dialog).getByLabelText('Paid on');
    await user.clear(day);
    await user.type(day, '05/11/2026');
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }));

    // Assert
    expect(await screen.findByRole('status')).toHaveTextContent(
      '€30.00 was recorded. The subscription is now paid.',
    );
    expect(JSON.parse(seen[0]?.body ?? '')).toEqual({
      amountCents: 3000,
      method: 'MB_WAY',
      paidOn: '2026-11-05',
    });
    expect(
      await screen.findByText('Paid', { selector: '[data-slot="badge"]' }),
    ).toBeInTheDocument();
  });

  it('refuses an amount that is not euros and cents before sending anything', async () => {
    // Arrange
    const { user } = await openLedger();
    const { seen, record } = recorder();
    server.use(
      http.post(ledgerUrl, async ({ request }) => {
        await record(request);
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Record payment' }));
    const dialog = await screen.findByRole('dialog', { name: 'Record a payment' });
    const amount = within(dialog).getByLabelText('Amount (€)');

    // Act
    await user.clear(amount);
    await user.type(amount, '12.345');
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }));

    // Assert
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('at most two decimals');
    expect(amount).toHaveAttribute('aria-invalid', 'true');
    expect(seen).toHaveLength(0);
  });

  it('shows the API refusal of more than is due in the sheet', async () => {
    // Arrange
    const { user } = await openLedger();
    server.use(
      http.post(ledgerUrl, () =>
        apiError(
          422,
          'BUSINESS_RULE_VIOLATION',
          'The amount is more than what is still due on this subscription (30.00)',
        ),
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Record payment' }));
    const dialog = await screen.findByRole('dialog', { name: 'Record a payment' });

    // Act
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }));

    // Assert
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'The amount is more than what is still due',
    );
  });
});

describe('reversing a payment', () => {
  it('asks first, then sends one request and reports what is due again', async () => {
    // Arrange
    const { user, state } = await openLedger();
    const { seen, record } = recorder();
    server.use(
      http.post(`/api/v1/payments/${PAYMENT_ID}/reversal`, async ({ request }) => {
        await record(request);
        state.ledger = ledgerAnswer({
          paidCents: 0,
          outstandingCents: 5000,
          payments: [paymentLine(), paymentLine({ id: 'r1', reversalOf: PAYMENT_ID })],
        });
        return HttpResponse.json(
          { paymentStatus: 'PENDING', outstandingCents: 5000, reversal: { id: 'r1' } },
          { status: 201 },
        );
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Reverse the payment of €20.00' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Reverse this payment?' });
    expect(seen).toHaveLength(0);

    // Act
    await user.click(within(dialog).getByRole('button', { name: 'Reverse payment' }));

    // Assert
    expect(await screen.findByRole('status')).toHaveTextContent(
      '€20.00 was reversed. €50.00 is still due.',
    );
    expect(seen).toHaveLength(1);
    expect(await screen.findByRole('article', { name: 'Reversal of €20.00' })).toBeInTheDocument();
  });

  it('shows a refusal in the dialog', async () => {
    // Arrange
    const { user } = await openLedger();
    server.use(
      http.post(`/api/v1/payments/${PAYMENT_ID}/reversal`, () =>
        apiError(409, 'CONFLICT', 'The payment was changed by someone else. Reload and try again.'),
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Reverse the payment of €20.00' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Reverse this payment?' });

    // Act
    await user.click(within(dialog).getByRole('button', { name: 'Reverse payment' }));

    // Assert
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'The payment was changed by someone else.',
    );
  });
});

describe('marking as overdue', () => {
  it('says the member cannot book, then marks it', async () => {
    // Arrange
    const { user, state } = await openLedger(undefined, fromMember);
    const { seen, record } = recorder();
    server.use(
      http.post(`${SUBSCRIPTIONS_URL}/${SUBSCRIPTION_ID}/overdue-marking`, async ({ request }) => {
        await record(request);
        state.ledger = ledgerAnswer({ paymentStatus: 'OVERDUE' });
        return HttpResponse.json({ id: SUBSCRIPTION_ID, paymentStatus: 'OVERDUE' });
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Mark as overdue' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Mark as overdue?' });
    expect(dialog).toHaveTextContent('Ana Silva will not be able to book');

    // Act
    await user.click(within(dialog).getByRole('button', { name: 'Mark as overdue' }));

    // Assert
    expect(await screen.findByRole('status')).toHaveTextContent('The subscription is now overdue.');
    expect(seen).toHaveLength(1);
    expect(seen[0]?.body).toBe('');
    expect(
      await screen.findByText('Overdue', { selector: '[data-slot="badge"]' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark as overdue' })).not.toBeInTheDocument();
  });
});
