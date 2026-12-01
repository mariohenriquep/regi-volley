import { useId } from 'react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { QueryState } from '@/components/QueryState';
import { labelOf, t } from '@/i18n';
import { formatDay } from '@/lib/lisbon';
import { usePageTitle } from '@/lib/usePageTitle';
import type { Plan, Subscription } from './model';
import { usePlan } from './usePlan';

// A Map, not an object: the status is the API's text, and a lookup of "constructor" must find nothing. Labels come
// from `t.plan` (`labelOf` does the same own-key lookup).
const PAYMENT_VARIANT = new Map<string, 'success' | 'warning' | 'destructive'>([
  ['PAID', 'success'],
  ['PENDING', 'warning'],
  ['OVERDUE', 'destructive'],
]);

function balance(subscription: Subscription): string | null {
  const { type, remaining } = subscription;
  if (type === 'MONTHLY_UNLIMITED') return t.plan.unlimited;
  if (remaining === undefined) return null;
  return type === 'MONTHLY_N_PER_WEEK'
    ? t.plan.sessionsLeftThisWeek(remaining)
    : t.plan.creditsLeft(remaining);
}

/** My plan (US-23): what the member holds, what is left, and whether the payment lets them book (RN-18). */
export function MyPlanPage() {
  usePageTitle(t.plan.title);
  const plan = usePlan();
  return (
    <section className="grid gap-4">
      <h1 className="text-2xl font-semibold">{t.plan.title}</h1>
      <QueryState query={plan} loadingLabel={t.plan.loading}>
        {(data) => <Subscriptions plan={data} />}
      </QueryState>
    </section>
  );
}

function Subscriptions({ plan }: { plan: Plan }) {
  if (plan.subscriptions.length === 0) {
    return (
      <div className="grid gap-1 py-8 text-center">
        <p className="font-medium">{t.plan.none}</p>
        <p className="text-sm text-muted-foreground">{t.plan.noneHint}</p>
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      {plan.subscriptions.map((subscription) => (
        <SubscriptionCard key={subscription.id} subscription={subscription} asOf={plan.asOf} />
      ))}
    </div>
  );
}

function SubscriptionCard({ subscription, asOf }: { subscription: Subscription; asOf: string }) {
  const titleId = useId();
  const paymentLabel = labelOf(t.plan.payment, subscription.paymentStatus);
  const paymentVariant = PAYMENT_VARIANT.get(subscription.paymentStatus);
  const left = balance(subscription);
  const upcoming = asOf !== '' && subscription.startDate > asOf;
  return (
    <article aria-labelledby={titleId} className="grid gap-3 surface p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="grid gap-0.5">
          <h2 id={titleId} className="text-base font-semibold">
            {subscription.planName}
          </h2>
          <p className="text-sm text-muted-foreground">
            {labelOf(t.plan.types, subscription.type) ?? subscription.type}
          </p>
        </div>
        <Badge variant={paymentVariant ?? 'secondary'}>
          {paymentLabel ?? subscription.paymentStatus}
        </Badge>
      </div>
      <p className="text-sm">
        {formatDay(subscription.startDate)} – {formatDay(subscription.endDate)}
      </p>
      {upcoming && (
        <p className="text-sm text-muted-foreground">
          {t.plan.startsOn(formatDay(subscription.startDate))}
        </p>
      )}
      {left && <p className="text-lg font-semibold">{left}</p>}
      {subscription.paymentStatus === 'OVERDUE' && (
        <Alert variant="destructive">
          <AlertDescription>{t.plan.overdue}</AlertDescription>
        </Alert>
      )}
    </article>
  );
}
