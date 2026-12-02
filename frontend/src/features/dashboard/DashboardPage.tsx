import {
  CalendarDaysIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  EuroIcon,
  HistoryIcon,
  MapPinIcon,
  PartyPopperIcon,
  TicketIcon,
  UserCheckIcon,
  UserRoundIcon,
  UsersIcon,
} from 'lucide-react';
import { useState, type ComponentType } from 'react';
import { Link } from 'react-router';
import { ErrorAlert } from '@/components/ErrorAlert';
import { QueryState } from '@/components/QueryState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useProfile } from '@/features/account/useProfile';
import { useIsAdmin } from '@/features/admin/useIsAdmin';
import { useIsStaff } from '@/features/coaching/useIsStaff';
import { balanceOf } from '@/features/plan/model';
import { usePlan } from '@/features/plan/usePlan';
import type { Session } from '@/features/sessions/model';
import { useWeek } from '@/features/sessions/useWeek';
import { labelOf, t } from '@/i18n';
import { addDays, dayHeading, formatTime, lisbonDay, mondayOf } from '@/lib/lisbon';
import { useLisbonToday } from '@/lib/useLisbonToday';
import { usePageTitle } from '@/lib/usePageTitle';
import { currentSubscriptions, nextBooking } from './model';

type Icon = ComponentType<{ className?: string }>;

interface Shortcut {
  to: string;
  title: string;
  hint: string;
  icon: Icon;
}

/** Read when rendering, so the texts follow the active language. */
function memberShortcuts(): Shortcut[] {
  const { features } = t.dashboard;
  return [
    { to: '/sessions', ...features.sessions, icon: CalendarDaysIcon },
    { to: '/me/plan', ...features.plan, icon: TicketIcon },
    { to: '/me/history', ...features.history, icon: HistoryIcon },
    { to: '/events', ...features.events, icon: PartyPopperIcon },
    { to: '/account', ...features.account, icon: UserRoundIcon },
  ];
}

/** The admin screens used week to week; the rest are one tap further, on the Admin home. */
function adminShortcuts(): Shortcut[] {
  const { screens } = t.admin;
  return [
    { to: '/admin/join-requests', ...screens.joinRequests, icon: UserCheckIcon },
    { to: '/admin/members', ...screens.members, icon: UsersIcon },
    { to: '/admin/payments', ...screens.payments, icon: EuroIcon },
    { to: '/admin/events', ...screens.events, icon: PartyPopperIcon },
  ];
}

/**
 * Home, after signing in: the next booked session and the plan in a line, then a shortcut to every feature the member
 * can use, grouped by role (member, coach, administrator). The roles only decide what is offered: the API authorises
 * every call again.
 */
export function DashboardPage() {
  usePageTitle(t.dashboard.title);
  const profile = useProfile();
  const { staff } = useIsStaff();
  const { admin } = useIsAdmin();
  const firstName = profile.data?.name.trim().split(/\s+/)[0] ?? '';

  return (
    <section className="grid gap-8">
      <div className="grid gap-1">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.dashboard.hello(firstName)}</h1>
        <p className="text-muted-foreground">{t.dashboard.lead}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <NextSessionCard />
        <PlanCard />
      </div>

      <ShortcutGroup
        id="dashboard-member"
        title={t.dashboard.forYou}
        shortcuts={memberShortcuts()}
      />
      {staff && (
        <ShortcutGroup
          id="dashboard-coaching"
          title={t.dashboard.coaching}
          shortcuts={[
            { to: '/coaching', ...t.dashboard.features.coaching, icon: ClipboardCheckIcon },
          ]}
        />
      )}
      {admin && (
        <ShortcutGroup
          id="dashboard-admin"
          title={t.dashboard.administration}
          shortcuts={adminShortcuts()}
          more={{ to: '/admin', label: t.dashboard.allAdmin }}
        />
      )}
    </section>
  );
}

/** This week and next: enough to find the next booking without asking the API for a range it does not offer. */
function NextSessionCard() {
  const today = useLisbonToday();
  const thisWeek = mondayOf(today);
  const current = useWeek(thisWeek);
  const following = useWeek(addDays(thisWeek, 7));
  const [now] = useState(() => new Date());
  const weeks = [current, following];
  const failed = weeks.find((week) => week.isError);

  return (
    <section
      aria-labelledby="dashboard-next"
      className="surface relative isolate grid content-start gap-3 overflow-hidden p-5"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 -z-10 size-56 rounded-full bg-brand opacity-25 blur-3xl"
      />
      <h2
        id="dashboard-next"
        className="text-sm font-semibold tracking-wide text-primary uppercase"
      >
        {t.dashboard.nextUp}
      </h2>
      {failed ? (
        <div className="grid gap-3">
          <ErrorAlert error={failed.error} />
          <Button
            variant="outline"
            className="h-11 w-fit"
            onClick={() => {
              for (const week of weeks) if (week.isError) void week.refetch();
            }}
          >
            {t.common.tryAgain}
          </Button>
        </div>
      ) : current.isSuccess && following.isSuccess ? (
        <NextOrNothing next={nextBooking([...current.data, ...following.data], now)} />
      ) : (
        <div role="status" aria-label={t.dashboard.nextLoading} aria-busy="true">
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      )}
    </section>
  );
}

function NextOrNothing({ next }: { next: Session | undefined }) {
  return next ? <NextSession session={next} /> : <NothingBooked />;
}

function NextSession({ session }: { session: Session }) {
  const { id, groupName, venueName, startsAt, endsAt, myStatus, waitlistPosition } = session;
  return (
    <div className="grid gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-0.5">
          <p className="text-sm font-semibold text-primary">{dayHeading(lisbonDay(startsAt))}</p>
          <p className="text-2xl font-extrabold tracking-tight whitespace-nowrap sm:text-3xl">
            {formatTime(startsAt)} – {formatTime(endsAt)}
          </p>
        </div>
        {myStatus === 'CONFIRMED' ? (
          <Badge variant="success">{t.sessions.confirmed}</Badge>
        ) : (
          <Badge variant="warning">{t.sessions.waitlisted}</Badge>
        )}
      </div>
      <div className="grid gap-1 text-sm">
        <p className="font-semibold">{groupName}</p>
        {venueName && (
          <p className="inline-flex items-center gap-1.5 text-muted-foreground">
            <MapPinIcon className="size-4" aria-hidden="true" />
            {venueName}
          </p>
        )}
        {myStatus === 'WAITLISTED' && waitlistPosition !== undefined && (
          <p className="font-medium">{t.sessions.waitlistPosition(waitlistPosition)}</p>
        )}
      </div>
      <Button asChild className="h-11 w-fit px-5">
        <Link to={`/sessions/${id}`}>{t.dashboard.openSession}</Link>
      </Button>
    </div>
  );
}

function NothingBooked() {
  return (
    <div className="grid gap-3">
      <p className="text-muted-foreground">{t.dashboard.nothingBooked}</p>
      <Button asChild className="h-11 w-fit px-5">
        <Link to="/sessions">{t.dashboard.bookNow}</Link>
      </Button>
    </div>
  );
}

function PlanCard() {
  const plan = usePlan();
  const today = useLisbonToday();
  return (
    <section aria-labelledby="dashboard-plan" className="surface grid content-start gap-3 p-5">
      <h2
        id="dashboard-plan"
        className="text-sm font-semibold tracking-wide text-primary uppercase"
      >
        {t.dashboard.yourPlan}
      </h2>
      <QueryState query={plan} loadingLabel={t.dashboard.planLoading}>
        {(data) => {
          const [subscription] = currentSubscriptions(data.subscriptions, data.asOf || today);
          if (!subscription) {
            return (
              <div className="grid gap-1">
                <p className="font-medium">{t.plan.none}</p>
                <p className="text-sm text-muted-foreground">{t.plan.noneHint}</p>
              </div>
            );
          }
          const left = balanceOf(subscription);
          return (
            <div className="grid gap-2">
              <p className="text-lg font-semibold">{subscription.planName}</p>
              {left && <p className="text-2xl font-extrabold tracking-tight">{left}</p>}
              {subscription.paymentStatus !== 'PAID' && (
                <Badge
                  variant={subscription.paymentStatus === 'OVERDUE' ? 'destructive' : 'warning'}
                  className="w-fit"
                >
                  {labelOf(t.plan.payment, subscription.paymentStatus) ??
                    subscription.paymentStatus}
                </Badge>
              )}
            </div>
          );
        }}
      </QueryState>
      <Link
        to="/me/plan"
        className="w-fit text-sm font-medium text-primary underline underline-offset-4"
      >
        {t.dashboard.seePlan}
      </Link>
    </section>
  );
}

function ShortcutGroup({
  id,
  title,
  shortcuts,
  more,
}: {
  id: string;
  title: string;
  shortcuts: Shortcut[];
  more?: { to: string; label: string };
}) {
  return (
    <section aria-labelledby={id} className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={id} className="text-xl font-bold tracking-tight">
          {title}
        </h2>
        {more && (
          <Link
            to={more.to}
            className="text-sm font-medium text-primary underline underline-offset-4"
          >
            {more.label}
          </Link>
        )}
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shortcuts.map(({ to, title: name, hint, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex h-full items-center gap-3 surface p-4 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="grid flex-1 gap-0.5">
                <span className="text-base font-semibold">{name}</span>
                <span className="text-sm text-muted-foreground">{hint}</span>
              </span>
              <ChevronRightIcon className="size-5 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
