import { ChevronRightIcon, PlusIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { formatCents } from '@/lib/money';
import { longDate } from '@/lib/lisbon';
import { plural } from '@/features/coaching/model';
import { paymentBadge } from '../payments/model';
import type { AdminNotice } from '../useAdminNotice';
import { AssignPlanSheet } from './AssignPlanSheet';
import type { MemberDetail, MemberSubscription } from './model';

/**
 * What the member holds (US-20, US-23): each subscription opens its payments, where they are recorded. An active member can
 * be given a new plan here; an anonymised or inactive one cannot (the API refuses a deactivated member).
 */
export function SubscriptionsSection({
  member,
  notice,
}: {
  member: MemberDetail;
  notice: AdminNotice;
}) {
  const [assigning, setAssigning] = useState(false);
  const { subscriptions, subscriptionsTruncated: truncated } = member;
  const canAssign = !member.anonymised && member.status === 'ACTIVE';
  return (
    <section aria-labelledby="subscriptions-heading" className="grid gap-3">
      <h2 id="subscriptions-heading" className="text-lg font-semibold">
        Subscriptions
      </h2>
      {canAssign && (
        <Button
          variant="outline"
          className="h-11 w-fit"
          onClick={(event) => {
            notice.remember(event.currentTarget);
            setAssigning(true);
          }}
        >
          <PlusIcon aria-hidden="true" />
          Assign plan
        </Button>
      )}
      {subscriptions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No subscriptions yet.</p>
      ) : (
        <ul aria-label="Subscriptions" className="grid gap-3">
          {subscriptions.map((subscription) => (
            <li key={subscription.id}>
              <SubscriptionCard subscription={subscription} member={member} />
            </li>
          ))}
        </ul>
      )}
      {truncated && (
        <p className="text-sm text-muted-foreground">
          Only the most recent subscriptions are shown.
        </p>
      )}

      <Dialog
        open={assigning}
        onOpenChange={(open) => {
          if (!open) setAssigning(false);
        }}
      >
        {assigning && (
          <AssignPlanSheet
            memberId={member.id}
            memberName={member.name}
            onSaved={(planName) => {
              setAssigning(false);
              notice.announce({
                text: `${planName} was assigned to ${member.name}. Record the payment from the new subscription.`,
              });
            }}
            onClose={() => {
              setAssigning(false);
            }}
            onCloseAutoFocus={notice.onCloseAutoFocus}
          />
        )}
      </Dialog>
    </section>
  );
}

function SubscriptionCard({
  subscription,
  member,
}: {
  subscription: MemberSubscription;
  member: MemberDetail;
}) {
  const titleId = useId();
  const { startDate, endDate, paidCents, priceCents, creditsLeft } = subscription;
  const payment = paymentBadge(subscription.paymentStatus);
  return (
    <Link
      to={`/admin/subscriptions/${subscription.id}`}
      state={{
        memberName: member.name,
        planName: subscription.planName,
        backTo: `/admin/members/${member.id}`,
        backLabel: `Back to ${member.name}`,
      }}
      aria-labelledby={titleId}
      className="flex items-center gap-3 rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="grid flex-1 gap-1.5">
        <span className="flex items-start justify-between gap-2">
          <span id={titleId} className="text-base font-semibold">
            {subscription.planName}
          </span>
          <Badge variant={payment.variant}>{payment.label}</Badge>
        </span>
        {startDate && endDate && (
          <span className="text-sm">
            {longDate(startDate)} – {longDate(endDate)}
          </span>
        )}
        {paidCents !== undefined && priceCents !== undefined && (
          <span className="text-sm">
            {formatCents(paidCents)} of {formatCents(priceCents)} paid
          </span>
        )}
        {creditsLeft !== undefined && (
          <span className="text-sm">{plural(creditsLeft, 'credit', 'credits')} left</span>
        )}
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}
