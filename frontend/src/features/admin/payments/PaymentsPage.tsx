import { ChevronRightIcon, DownloadIcon } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { ErrorAlert } from '@/components/ErrorAlert';
import { QueryState } from '@/components/QueryState';
import { SelectField } from '@/components/form/SelectField';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { longDate } from '@/lib/lisbon';
import { formatCents } from '@/lib/money';
import { isForbidden } from '../forbidden';
import { SetupScreen } from '../setup/SetupScreen';
import { usePlans } from '../setup/plans/usePlans';
import {
  filterLabel,
  PAYMENT_STATUSES,
  type PaymentStatus,
  paymentBadge,
  resolvePaymentStatus,
  type SubscriptionEntry,
} from './model';
import { useCsvExport, useSubscriptionsByStatus } from './usePayments';

const EMPTY: Record<PaymentStatus, { title: string; hint: string }> = {
  PENDING: {
    title: 'Nothing pending',
    hint: 'Every subscription ending around now is paid or marked overdue.',
  },
  OVERDUE: {
    title: 'Nobody is overdue',
    hint: 'Mark a pending subscription as overdue from its page.',
  },
  PAID: {
    title: 'No paid subscriptions',
    hint: 'Payments you record appear here once a subscription is paid in full.',
  },
};

/**
 * Who has paid (US-22, RN-18): the subscriptions in one payment status, pending first, with a CSV of the same list. The
 * status lives in the address (`?status=`), so a reload or a shared link shows the same list. Each row opens the subscription,
 * where payments are recorded and reversed.
 */
export function PaymentsPage() {
  const [params, setParams] = useSearchParams();
  const status = resolvePaymentStatus(params.get('status'));
  const subscriptions = useSubscriptionsByStatus(status);
  const plans = usePlans();
  const csv = useCsvExport();
  const planNames = new Map((plans.data ?? []).map((plan) => [plan.id, plan.name]));

  return (
    <SetupScreen title="Payments" forbidden={isForbidden(subscriptions.error)}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-40 flex-1">
          <SelectField
            id="payment-status"
            label="Payment status"
            value={status}
            onChange={(event) => {
              const chosen = resolvePaymentStatus(event.target.value);
              csv.reset();
              setParams(
                (current) => {
                  const next = new URLSearchParams(current);
                  next.set('status', chosen);
                  return next;
                },
                { replace: true },
              );
            }}
          >
            {PAYMENT_STATUSES.map((option) => (
              <option key={option} value={option}>
                {filterLabel(option)}
              </option>
            ))}
          </SelectField>
        </div>
        <Button
          variant="outline"
          className="h-10"
          disabled={csv.isPending}
          onClick={() => {
            csv.mutate(status);
          }}
        >
          <DownloadIcon aria-hidden="true" />
          {csv.isPending ? 'Preparing…' : 'Download CSV'}
        </Button>
      </div>
      {csv.error != null && <ErrorAlert error={csv.error} />}

      <QueryState query={subscriptions} loadingLabel="Loading subscriptions">
        {(rows) =>
          rows.length === 0 ? (
            <div className="grid justify-items-center gap-2 py-8 text-center">
              <p className="font-medium">{EMPTY[status].title}</p>
              <p className="text-sm text-muted-foreground">{EMPTY[status].hint}</p>
            </div>
          ) : (
            <ul aria-label={`${filterLabel(status)} subscriptions`} className="grid gap-3">
              {rows.map((row) => (
                <li key={row.subscriptionId}>
                  <SubscriptionRow
                    row={row}
                    planName={row.planId ? planNames.get(row.planId) : undefined}
                    status={status}
                  />
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
      <p className="text-sm text-muted-foreground">
        Subscriptions ending up to a year before or after today. The CSV holds the same rows.
      </p>
    </SetupScreen>
  );
}

function SubscriptionRow({
  row,
  planName,
  status,
}: {
  row: SubscriptionEntry;
  planName: string | undefined;
  status: PaymentStatus;
}) {
  const badge = paymentBadge(row.paymentStatus);
  const name = row.memberName || 'Member';
  return (
    <Link
      to={`/admin/subscriptions/${row.subscriptionId}`}
      state={{
        memberName: name,
        planName,
        backTo: `/admin/payments?status=${status}`,
        backLabel: 'Back to Payments',
      }}
      aria-label={planName ? `${name}, ${planName}` : name}
      className="flex items-center gap-3 rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="grid flex-1 gap-1">
        <span className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-base font-semibold">{name}</span>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </span>
        {planName && <span className="text-sm">{planName}</span>}
        {row.startDate && row.endDate && (
          <span className="text-sm text-muted-foreground">
            {longDate(row.startDate)} – {longDate(row.endDate)}
          </span>
        )}
        {row.priceCents !== undefined && (
          <span className="text-sm">Price {formatCents(row.priceCents)}</span>
        )}
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}
