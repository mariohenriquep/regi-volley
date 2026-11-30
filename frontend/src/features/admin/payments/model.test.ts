import { describe, expect, it } from 'vitest';
import {
  isReversible,
  paymentBadge,
  type PaymentLine,
  readLedgerContext,
  resolvePaymentStatus,
  toEntries,
  toLedger,
} from './model';

const line = (overrides: Partial<PaymentLine> = {}): PaymentLine => ({
  id: 'p1',
  amountCents: 2000,
  paidOn: '2026-11-02',
  method: 'CASH',
  recordedAt: undefined,
  recordedByName: undefined,
  reversalOf: undefined,
  ...overrides,
});

describe('the payment status filter', () => {
  it('keeps a known status and makes anything else "pending"', () => {
    // Arrange / Act / Assert
    expect(resolvePaymentStatus('OVERDUE')).toBe('OVERDUE');
    expect(resolvePaymentStatus('PAID')).toBe('PAID');
    expect(resolvePaymentStatus('paid')).toBe('PENDING');
    expect(resolvePaymentStatus('constructor')).toBe('PENDING');
    expect(resolvePaymentStatus(null)).toBe('PENDING');
  });
});

describe('the payment badge', () => {
  it('names the known statuses and shows an unknown one as written', () => {
    // Arrange / Act / Assert
    expect(paymentBadge('PAID')).toEqual({ label: 'Paid', variant: 'success' });
    expect(paymentBadge('OVERDUE')).toEqual({ label: 'Overdue', variant: 'destructive' });
    expect(paymentBadge('REFUNDED')).toEqual({ label: 'REFUNDED', variant: 'outline' });
    expect(paymentBadge('constructor')).toEqual({ label: 'constructor', variant: 'outline' });
  });
});

describe('reading the answers', () => {
  it('leaves out list rows without an id and treats a non-list as empty', () => {
    // Arrange
    const raw = [
      { subscriptionId: 's1', memberName: 'Ana', endDate: 'soon' },
      { memberName: 'No id' },
      null,
    ];

    // Act
    const entries = toEntries(raw);

    // Assert
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      subscriptionId: 's1',
      memberName: 'Ana',
      endDate: undefined,
    });
    expect(toEntries({ rows: [] })).toEqual([]);
  });

  it('reads a ledger and drops lines without an amount', () => {
    // Arrange / Act
    const ledger = toLedger({
      subscriptionId: 's1',
      paymentStatus: 'PENDING',
      priceCents: 5000,
      paidCents: 2000,
      outstandingCents: 3000,
      payments: [{ id: 'p1', amountCents: 2000, method: 'CASH' }, { id: 'p2' }],
    });

    // Assert
    expect(ledger?.payments.map(({ id }) => id)).toEqual(['p1']);
    expect(toLedger({})).toBeNull();
  });
});

describe('reversibility', () => {
  it('allows one reversal of a payment and none of a reversal', () => {
    // Arrange
    const payment = line();
    const other = line({ id: 'p2' });
    const reversal = line({ id: 'r1', reversalOf: 'p1' });
    const all = [payment, other, reversal];

    // Act / Assert
    expect(isReversible(payment, all)).toBe(false);
    expect(isReversible(other, all)).toBe(true);
    expect(isReversible(reversal, all)).toBe(false);
  });
});

describe('where the subscription page was opened from', () => {
  it('reads the names and the way back from the navigation state', () => {
    // Arrange / Act
    const context = readLedgerContext({
      memberName: 'Ana',
      planName: 'Pack',
      backTo: '/admin/members/m1',
      backLabel: 'Back to Ana',
    });

    // Assert
    expect(context).toEqual({
      memberName: 'Ana',
      planName: 'Pack',
      backTo: '/admin/members/m1',
      backLabel: 'Back to Ana',
    });
  });

  it.each(['//evil.example', 'https://evil.example', '/\\evil.example', 'admin'])(
    'never goes back to %s, only to the payments list',
    (backTo) => {
      // Arrange / Act
      const context = readLedgerContext({ backTo, backLabel: 'Back' });

      // Assert
      expect(context.backTo).toBe('/admin/payments');
      expect(context.backLabel).toBe('Back to Payments');
    },
  );

  it('falls back to the payments list without a state', () => {
    // Arrange / Act / Assert
    expect(readLedgerContext(null)).toEqual({
      backTo: '/admin/payments',
      backLabel: 'Back to Payments',
    });
    expect(readLedgerContext('text').memberName).toBeUndefined();
  });
});
