import type { components } from '@/api/schema.gen';
import { isCalendarDay, isInstant } from '@/lib/dates';

type Schemas = components['schemas'];

/** The payment statuses the list can show (`paymentStatus` of `GET /subscriptions`), in the order the filter offers them. */
export const PAYMENT_STATUSES = ['PENDING', 'OVERDUE', 'PAID'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** The filter an address asks for; anything else (or nothing) is "pending", the list an administrator works through. */
export function resolvePaymentStatus(asked: string | null): PaymentStatus {
  return PAYMENT_STATUSES.find((status) => status === asked) ?? 'PENDING';
}

// A Map, not an object: the status is the API's text, and a lookup of "constructor" must find nothing.
const STATUS = new Map<
  string,
  { label: string; filter: string; variant: 'success' | 'warning' | 'destructive' }
>([
  ['PENDING', { label: 'Payment pending', filter: 'Pending', variant: 'warning' }],
  ['OVERDUE', { label: 'Overdue', filter: 'Overdue', variant: 'destructive' }],
  ['PAID', { label: 'Paid', filter: 'Paid', variant: 'success' }],
]);

/** The badge of a payment status; a word this version does not know is shown as the API wrote it. */
export function paymentBadge(status: string): {
  label: string;
  variant: 'success' | 'warning' | 'destructive' | 'outline';
} {
  const known = STATUS.get(status);
  return known
    ? { label: known.label, variant: known.variant }
    : { label: status, variant: 'outline' };
}

export const filterLabel = (status: PaymentStatus) => STATUS.get(status)?.filter ?? status;

/** How a payment was made (`RecordPaymentRequest.method`), with the words the screens use. */
export const PAYMENT_METHODS = [
  { method: 'CASH', label: 'Cash' },
  { method: 'TRANSFER', label: 'Bank transfer' },
  { method: 'MB_WAY', label: 'MB WAY' },
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]['method'];

export function isPaymentMethod(value: string): value is PaymentMethod {
  return PAYMENT_METHODS.some(({ method }) => method === value);
}

export const methodLabel = (method: string) =>
  PAYMENT_METHODS.find((known) => known.method === method)?.label ?? method;

/** A row of the payment-status list. The generated type marks every field optional, so the answer is read once, here. */
export interface SubscriptionEntry {
  subscriptionId: string;
  memberId: string | undefined;
  memberName: string;
  planId: string | undefined;
  type: string;
  startDate: string | undefined;
  endDate: string | undefined;
  priceCents: number | undefined;
  paymentStatus: string;
}

function toEntry(raw: Schemas['SubscriptionPaymentEntryResponse']): SubscriptionEntry | null {
  if (!raw.subscriptionId) return null;
  return {
    subscriptionId: raw.subscriptionId,
    memberId: raw.memberId,
    memberName: raw.memberName ?? '',
    planId: raw.planId,
    type: raw.type ?? '',
    startDate: isCalendarDay(raw.startDate) ? raw.startDate : undefined,
    endDate: isCalendarDay(raw.endDate) ? raw.endDate : undefined,
    priceCents: typeof raw.priceCents === 'number' ? raw.priceCents : undefined,
    paymentStatus: raw.paymentStatus ?? '',
  };
}

/** The list in the order the API gives it; a payload that is not a list is an empty one. */
export function toEntries(raw: unknown): SubscriptionEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row: unknown) =>
    typeof row === 'object' && row !== null ? (toEntry(row) ?? []) : [],
  );
}

/** One line of a subscription's ledger: a payment, or the reversal of one (`reversalOf` set, counted negatively). */
export interface PaymentLine {
  id: string;
  amountCents: number;
  paidOn: string | undefined;
  method: string;
  recordedAt: string | undefined;
  recordedByName: string | undefined;
  reversalOf: string | undefined;
}

export interface SubscriptionLedger {
  subscriptionId: string;
  paymentStatus: string;
  priceCents: number;
  paidCents: number;
  outstandingCents: number;
  /** Oldest first, as the API gives them. */
  payments: PaymentLine[];
}

function toLine(raw: Schemas['PaymentLineView']): PaymentLine | null {
  if (!raw.id || typeof raw.amountCents !== 'number') return null;
  return {
    id: raw.id,
    amountCents: raw.amountCents,
    paidOn: isCalendarDay(raw.paidOn) ? raw.paidOn : undefined,
    method: raw.method ?? '',
    recordedAt: isInstant(raw.recordedAt) ? raw.recordedAt : undefined,
    recordedByName: raw.recordedByName,
    reversalOf: raw.reversalOf,
  };
}

export function toLedger(raw: Schemas['SubscriptionPaymentsResponse']): SubscriptionLedger | null {
  if (!raw.subscriptionId) return null;
  const payments: unknown = raw.payments;
  return {
    subscriptionId: raw.subscriptionId,
    paymentStatus: raw.paymentStatus ?? '',
    priceCents: raw.priceCents ?? 0,
    paidCents: raw.paidCents ?? 0,
    outstandingCents: raw.outstandingCents ?? 0,
    payments: Array.isArray(payments)
      ? payments.flatMap((row: unknown) =>
          typeof row === 'object' && row !== null ? (toLine(row) ?? []) : [],
        )
      : [],
  };
}

/**
 * Whether a line can still be reversed (RN-19): a reversal is never reversed, and a payment only once. The API decides; this
 * only keeps the button off where it would surely be refused.
 */
export function isReversible(line: PaymentLine, all: PaymentLine[]): boolean {
  return line.reversalOf === undefined && !all.some((other) => other.reversalOf === line.id);
}

/**
 * Where the subscription screen was opened from, carried in the navigation state: the member's name and the plan's, which
 * the ledger does not repeat, and the way back. Navigation state is anything a page put there, so it is read as `unknown`.
 */
export interface LedgerContext {
  memberName?: string;
  planName?: string;
  backTo: string;
  backLabel: string;
}

const DEFAULT_CONTEXT: LedgerContext = { backTo: '/admin/payments', backLabel: 'Back to Payments' };

const text = (value: unknown) => (typeof value === 'string' && value ? value : undefined);

export function readLedgerContext(state: unknown): LedgerContext {
  if (typeof state !== 'object' || state === null) return DEFAULT_CONTEXT;
  const raw = state as Record<string, unknown>;
  const backTo = text(raw.backTo);
  const backLabel = text(raw.backLabel);
  // Only a path of this app: a state never sends anyone elsewhere.
  const safeBack =
    backTo?.startsWith('/') && !backTo.startsWith('//') && !backTo.includes('\\')
      ? backTo
      : undefined;
  return {
    memberName: text(raw.memberName),
    planName: text(raw.planName),
    ...(safeBack && backLabel
      ? { backTo: safeBack, backLabel }
      : { backTo: DEFAULT_CONTEXT.backTo, backLabel: DEFAULT_CONTEXT.backLabel }),
  };
}
