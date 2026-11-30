import { ArrowLeftIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { ApiError } from '@/api/errors';
import { QueryState } from '@/components/QueryState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { formatDateTime, longDate } from '@/lib/lisbon';
import { formatCents } from '@/lib/money';
import { usePageTitle } from '@/lib/usePageTitle';
import { ConfirmDialog } from '../ConfirmDialog';
import { isForbidden } from '../forbidden';
import { NotAdmin } from '../NotAdmin';
import { useAdminNotice } from '../useAdminNotice';
import {
  isReversible,
  type LedgerContext,
  methodLabel,
  type PaymentLine,
  paymentBadge,
  readLedgerContext,
  type SubscriptionLedger,
} from './model';
import { RecordPaymentSheet } from './RecordPaymentSheet';
import { useLedger, useMarkOverdue, useReversePayment } from './usePayments';

/** "Paid" / "€30.00 is still due": what the status means for the administrator, after a change. */
function afterChange(paymentStatus: string, outstandingCents: number | undefined): string {
  if (paymentStatus === 'PAID') return 'The subscription is now paid.';
  return outstandingCents === undefined ? '' : `${formatCents(outstandingCents)} is still due.`;
}

/**
 * One subscription's payments (US-21, RN-17 to RN-19): the price, what was paid and what is still due, every payment and
 * reversal oldest first, and the administrator's actions: record a payment, reverse one (a payment is never deleted), and
 * mark a pending subscription as overdue. The member's and plan's names come with the link that opened the page.
 */
export function SubscriptionPaymentsPage() {
  const { subscriptionId = '' } = useParams();
  const state: unknown = useLocation().state;
  const context = readLedgerContext(state);
  const ledger = useLedger(subscriptionId);
  const title = context.memberName ?? 'Subscription';
  usePageTitle(`Payments of ${title}`);

  const back = (
    <Link
      to={context.backTo}
      className="flex w-fit items-center gap-1 text-sm text-primary underline underline-offset-4"
    >
      <ArrowLeftIcon className="size-4" aria-hidden="true" />
      {context.backLabel}
    </Link>
  );

  if (isForbidden(ledger.error)) {
    return (
      <section className="grid gap-4">
        <h1 className="text-2xl font-semibold">Subscription</h1>
        <NotAdmin />
      </section>
    );
  }
  if (ledger.error instanceof ApiError && ledger.error.status === 404) {
    return (
      <section className="grid gap-4">
        <h1 className="text-2xl font-semibold">Subscription</h1>
        {back}
        <p className="py-8 text-center font-medium">This subscription was not found.</p>
      </section>
    );
  }

  return (
    <section className="grid gap-5">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {context.planName && <p className="text-muted-foreground">{context.planName}</p>}
      </div>
      {back}
      <QueryState query={ledger} loadingLabel="Loading the payments">
        {(data) =>
          data ? (
            <LedgerBody ledger={data} context={context} />
          ) : (
            <p>This subscription could not be shown.</p>
          )
        }
      </QueryState>
    </section>
  );
}

type Asking = { kind: 'record' } | { kind: 'reverse'; line: PaymentLine } | { kind: 'overdue' };

function LedgerBody({ ledger, context }: { ledger: SubscriptionLedger; context: LedgerContext }) {
  const notice = useAdminNotice();
  const [asking, setAsking] = useState<Asking | null>(null);
  const reverse = useReversePayment();
  const overdue = useMarkOverdue();
  const badge = paymentBadge(ledger.paymentStatus);
  const close = () => {
    setAsking(null);
  };
  const open = (next: Asking, control: HTMLElement) => {
    notice.remember(control);
    reverse.reset();
    overdue.reset();
    setAsking(next);
  };

  return (
    <>
      {notice.notice}
      <section
        aria-labelledby="balance-heading"
        className="grid gap-2 rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="balance-heading" className="text-lg font-semibold">
            Balance
          </h2>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Price</dt>
          <dd>{formatCents(ledger.priceCents)}</dd>
          <dt className="text-muted-foreground">Paid</dt>
          <dd>{formatCents(ledger.paidCents)}</dd>
          <dt className="text-muted-foreground">Still due</dt>
          <dd className="font-semibold">{formatCents(ledger.outstandingCents)}</dd>
        </dl>
        <div className="flex flex-wrap gap-2 pt-1">
          {ledger.outstandingCents > 0 && (
            <Button
              className="h-11"
              onClick={(event) => {
                open({ kind: 'record' }, event.currentTarget);
              }}
            >
              <PlusIcon aria-hidden="true" />
              Record payment
            </Button>
          )}
          {ledger.paymentStatus === 'PENDING' && (
            <Button
              variant="outline"
              className="h-11"
              onClick={(event) => {
                open({ kind: 'overdue' }, event.currentTarget);
              }}
            >
              Mark as overdue
            </Button>
          )}
        </div>
      </section>

      <PaymentsList
        ledger={ledger}
        onReverse={(line, control) => {
          open({ kind: 'reverse', line }, control);
        }}
      />

      <Dialog
        open={asking?.kind === 'record'}
        onOpenChange={(next) => {
          if (!next) close();
        }}
      >
        {asking?.kind === 'record' && (
          <RecordPaymentSheet
            subscriptionId={ledger.subscriptionId}
            outstandingCents={ledger.outstandingCents}
            onSaved={({ amountCents, paymentStatus, outstandingCents }) => {
              close();
              notice.announce({
                text: `${formatCents(amountCents)} was recorded. ${afterChange(paymentStatus, outstandingCents)}`.trim(),
              });
            }}
            onClose={close}
            onCloseAutoFocus={notice.onCloseAutoFocus}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={asking?.kind === 'reverse'}
        title="Reverse this payment?"
        description={
          asking?.kind === 'reverse'
            ? `A reversal of ${formatCents(asking.line.amountCents)} is added and counted against the paid total. The payment stays in the history and cannot be reversed again.`
            : ''
        }
        confirmLabel="Reverse payment"
        pendingLabel="Reversing…"
        destructive
        pending={reverse.isPending}
        error={reverse.error}
        onConfirm={() => {
          if (asking?.kind !== 'reverse') return;
          const { amountCents, id } = asking.line;
          reverse.mutate(id, {
            onSuccess: (answer) => {
              close();
              notice.announce({
                tone: 'warning',
                text: `${formatCents(amountCents)} was reversed. ${afterChange(answer.paymentStatus, answer.outstandingCents)}`.trim(),
              });
            },
          });
        }}
        onClose={close}
        onCloseAutoFocus={notice.onCloseAutoFocus}
      />

      <ConfirmDialog
        open={asking?.kind === 'overdue'}
        title="Mark as overdue?"
        description={`${context.memberName ?? 'The member'} will not be able to book until this subscription is paid in full.`}
        confirmLabel="Mark as overdue"
        pendingLabel="Marking…"
        destructive
        pending={overdue.isPending}
        error={overdue.error}
        onConfirm={() => {
          overdue.mutate(ledger.subscriptionId, {
            onSuccess: () => {
              close();
              notice.announce({ tone: 'warning', text: 'The subscription is now overdue.' });
            },
          });
        }}
        onClose={close}
        onCloseAutoFocus={notice.onCloseAutoFocus}
      />
    </>
  );
}

function PaymentsList({
  ledger,
  onReverse,
}: {
  ledger: SubscriptionLedger;
  onReverse: (line: PaymentLine, control: HTMLElement) => void;
}) {
  return (
    <section aria-labelledby="payments-heading" className="grid gap-3">
      <h2 id="payments-heading" className="text-lg font-semibold">
        Payments
      </h2>
      {ledger.payments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
      ) : (
        <ul aria-label="Payments" className="grid gap-2">
          {ledger.payments.map((line) => (
            <li key={line.id}>
              <PaymentRow line={line} all={ledger.payments} onReverse={onReverse} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PaymentRow({
  line,
  all,
  onReverse,
}: {
  line: PaymentLine;
  all: PaymentLine[];
  onReverse: (line: PaymentLine, control: HTMLElement) => void;
}) {
  const reversal = line.reversalOf !== undefined;
  const reversed = !reversal && !isReversible(line, all);
  const amount = `${reversal ? '−' : ''}${formatCents(line.amountCents)}`;
  return (
    <article
      aria-label={`${reversal ? 'Reversal' : 'Payment'} of ${formatCents(line.amountCents)}`}
      className="grid gap-1 rounded-xl bg-card p-3 text-card-foreground ring-1 ring-foreground/10"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={reversal ? 'font-semibold text-destructive' : 'font-semibold'}>
          {amount}
        </span>
        {reversal && <Badge variant="outline">Reversal</Badge>}
        {reversed && <Badge variant="outline">Reversed</Badge>}
      </div>
      <p className="text-sm">
        {[line.paidOn ? longDate(line.paidOn) : null, reversal ? null : methodLabel(line.method)]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {(line.recordedByName || line.recordedAt) && (
        <p className="text-sm text-muted-foreground">
          Recorded{line.recordedByName ? ` by ${line.recordedByName}` : ''}
          {line.recordedAt ? ` on ${formatDateTime(line.recordedAt)}` : ''}
        </p>
      )}
      {isReversible(line, all) && (
        <div>
          <Button
            variant="outline"
            className="h-11 px-4"
            onClick={(event) => {
              onReverse(line, event.currentTarget);
            }}
          >
            Reverse <span className="sr-only">the payment of {formatCents(line.amountCents)}</span>
          </Button>
        </div>
      )}
    </article>
  );
}
