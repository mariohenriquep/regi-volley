import { ChevronRightIcon, DownloadIcon } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { ErrorAlert } from '@/components/ErrorAlert';
import { QueryState } from '@/components/QueryState';
import { SelectField } from '@/components/form/SelectField';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDay } from '@/lib/lisbon';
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
import { t } from '@/i18n';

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
    <SetupScreen title={t.payments.title} forbidden={isForbidden(subscriptions.error)}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-40 flex-1">
          <SelectField
            id="payment-status"
            label={t.payments.status}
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
          {csv.isPending ? t.payments.preparing : t.payments.download}
        </Button>
      </div>
      {csv.error != null && <ErrorAlert error={csv.error} />}

      <QueryState query={subscriptions} loadingLabel={t.payments.loading}>
        {(rows) =>
          rows.length === 0 ? (
            <div className="grid justify-items-center gap-2 py-8 text-center">
              <p className="font-medium">{t.payments.empty[status].title}</p>
              <p className="text-sm text-muted-foreground">{t.payments.empty[status].hint}</p>
            </div>
          ) : (
            <ul aria-label={t.payments.list(filterLabel(status))} className="grid gap-3">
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
      <p className="text-sm text-muted-foreground">{t.payments.range}</p>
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
  const name = row.memberName || t.payments.member;
  return (
    <Link
      to={`/admin/subscriptions/${row.subscriptionId}`}
      state={{
        memberName: name,
        planName,
        backTo: `/admin/payments?status=${status}`,
        backLabel: t.payments.back,
      }}
      aria-label={planName ? `${name}, ${planName}` : name}
      className="flex items-center gap-3 surface p-4 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="grid flex-1 gap-1">
        <span className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-base font-semibold">{name}</span>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </span>
        {planName && <span className="text-sm">{planName}</span>}
        {row.startDate && row.endDate && (
          <span className="text-sm text-muted-foreground">
            {formatDay(row.startDate)} – {formatDay(row.endDate)}
          </span>
        )}
        {row.priceCents !== undefined && (
          <span className="text-sm">{t.payments.price(formatCents(row.priceCents))}</span>
        )}
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}
