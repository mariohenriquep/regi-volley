import { ArrowLeftIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { ApiError } from '@/api/errors';
import { QueryState } from '@/components/QueryState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { formatDateTime, formatDay } from '@/lib/lisbon';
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
import { t } from '@/i18n';

/** "Paid" / "€30.00 is still due": what the status means for the administrator, after a change. */
function afterChange(paymentStatus: string, outstandingCents: number | undefined): string {
  if (paymentStatus === 'PAID') return t.ledger.nowPaid;
  return outstandingCents === undefined ? '' : t.ledger.stillDue(formatCents(outstandingCents));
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
  const title = context.memberName ?? t.ledger.subscription;
  usePageTitle(t.ledger.pageTitle(title));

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
        <h1 className="text-2xl font-semibold">{t.ledger.subscription}</h1>
        <NotAdmin />
      </section>
    );
  }
  if (ledger.error instanceof ApiError && ledger.error.status === 404) {
    return (
      <section className="grid gap-4">
        <h1 className="text-2xl font-semibold">{t.ledger.subscription}</h1>
        {back}
        <p className="py-8 text-center font-medium">{t.ledger.notFound}</p>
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
      <QueryState query={ledger} loadingLabel={t.ledger.loading}>
        {(data) =>
          data ? <LedgerBody ledger={data} context={context} /> : <p>{t.ledger.cannotShow}</p>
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
      <section aria-labelledby="balance-heading" className="grid gap-2 surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="balance-heading" className="text-lg font-semibold">
            {t.ledger.balance}
          </h2>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{t.ledger.price}</dt>
          <dd>{formatCents(ledger.priceCents)}</dd>
          <dt className="text-muted-foreground">{t.ledger.paid}</dt>
          <dd>{formatCents(ledger.paidCents)}</dd>
          <dt className="text-muted-foreground">{t.ledger.due}</dt>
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
              {t.ledger.record}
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
              {t.ledger.markOverdue}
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
                text: `${t.ledger.recorded(formatCents(amountCents))} ${afterChange(paymentStatus, outstandingCents)}`.trim(),
              });
            }}
            onClose={close}
            onCloseAutoFocus={notice.onCloseAutoFocus}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={asking?.kind === 'reverse'}
        title={t.ledger.reverseTitle}
        description={
          asking?.kind === 'reverse'
            ? t.ledger.reverseBody(formatCents(asking.line.amountCents))
            : ''
        }
        confirmLabel={t.ledger.reverseConfirm}
        pendingLabel={t.ledger.reversing}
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
                text: `${t.ledger.reversed(formatCents(amountCents))} ${afterChange(answer.paymentStatus, answer.outstandingCents)}`.trim(),
              });
            },
          });
        }}
        onClose={close}
        onCloseAutoFocus={notice.onCloseAutoFocus}
      />

      <ConfirmDialog
        open={asking?.kind === 'overdue'}
        title={t.ledger.overdueTitle}
        description={t.ledger.overdueBody(context.memberName)}
        confirmLabel={t.ledger.markOverdue}
        pendingLabel={t.ledger.marking}
        destructive
        pending={overdue.isPending}
        error={overdue.error}
        onConfirm={() => {
          overdue.mutate(ledger.subscriptionId, {
            onSuccess: () => {
              close();
              notice.announce({ tone: 'warning', text: t.ledger.nowOverdue });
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
        {t.ledger.payments}
      </h2>
      {ledger.payments.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.ledger.none}</p>
      ) : (
        <ul aria-label={t.ledger.payments} className="grid gap-2">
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
      aria-label={t.ledger.lineLabel(reversal, formatCents(line.amountCents))}
      className="grid gap-1 surface p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={reversal ? 'font-semibold text-destructive' : 'font-semibold'}>
          {amount}
        </span>
        {reversal && <Badge variant="outline">{t.ledger.reversal}</Badge>}
        {reversed && <Badge variant="outline">{t.ledger.wasReversed}</Badge>}
      </div>
      <p className="text-sm">
        {[line.paidOn ? formatDay(line.paidOn) : null, reversal ? null : methodLabel(line.method)]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {(line.recordedByName || line.recordedAt) && (
        <p className="text-sm text-muted-foreground">
          {t.ledger.recordedBy(
            line.recordedByName,
            line.recordedAt ? formatDateTime(line.recordedAt) : undefined,
          )}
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
            {t.ledger.reverse}{' '}
            <span className="sr-only">{t.ledger.reverseWhich(formatCents(line.amountCents))}</span>
          </Button>
        </div>
      )}
    </article>
  );
}
