import { ArrowLeftIcon, MapPinIcon, WhistleIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ErrorAlert } from '@/components/ErrorAlert';
import { QueryState } from '@/components/QueryState';
import { SeatsMeter } from '@/components/SeatsMeter';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/features/coaching/StatusBadge';
import { Notice } from '@/features/sessions/Notice';
import { t } from '@/i18n';
import { dayHeading, formatTime, lisbonDay, mondayOf } from '@/lib/lisbon';
import { usePageTitle } from '@/lib/usePageTitle';
import type { SessionDetails } from './model';
import { SessionNoteCard } from './SessionNoteCard';
import { useSessionDetails } from './useSessionDetails';

/**
 * A session as a member opens it (issue #124): when and where, who coaches it, who is coming (short names, the caller
 * marked) and the coach's message. The session's coach or an administrator can write, edit or remove the message here.
 */
export function SessionDetailsPage() {
  usePageTitle(t.sessionDetail.title);
  const { sessionId = '' } = useParams();
  const details = useSessionDetails(sessionId);

  return (
    <section className="grid gap-4">
      <h1 className="sr-only">{t.sessionDetail.title}</h1>
      <QueryState query={details} loadingLabel={t.sessionDetail.loading}>
        {(data) => (data ? <DetailsBody details={data} /> : <ErrorAlert error={null} />)}
      </QueryState>
    </section>
  );
}

function DetailsBody({ details }: { details: SessionDetails }) {
  const titleId = useId();
  const comingId = useId();
  const [notice, setNotice] = useState<string | null>(null);
  const week = mondayOf(lisbonDay(details.startsAt));

  return (
    <>
      <Link
        to={`/sessions?week=${week}`}
        className="flex w-fit items-center gap-1 text-sm text-primary underline underline-offset-4"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        {t.sessionDetail.back}
      </Link>

      {notice && (
        <Notice
          onDismiss={() => {
            setNotice(null);
          }}
        >
          {notice}
        </Notice>
      )}

      <section aria-labelledby={titleId} className="grid gap-3 surface p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="grid gap-0.5">
            <h2 id={titleId} className="text-xl font-semibold">
              {details.groupName ?? t.sessionDetail.untitled}
            </h2>
            <p className="text-sm font-medium">
              {dayHeading(lisbonDay(details.startsAt))}, {formatTime(details.startsAt)} –{' '}
              {formatTime(details.endsAt)}
            </p>
            {details.venueName && (
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPinIcon className="size-4" aria-hidden="true" />
                {details.venueName}
              </p>
            )}
          </div>
          {details.status !== 'SCHEDULED' ? (
            <StatusBadge status={details.status} />
          ) : details.myBookingStatus === 'CONFIRMED' ? (
            <Badge variant="success">{t.sessions.confirmed}</Badge>
          ) : details.myBookingStatus === 'WAITLISTED' ? (
            <Badge variant="warning">{t.sessions.waitlisted}</Badge>
          ) : null}
        </div>

        {details.cancellationReason && (
          <p className="text-sm text-destructive">
            {t.sessionDetail.cancelledBecause(details.cancellationReason)}
          </p>
        )}
        {details.status === 'SCHEDULED' && details.myBookingStatus === 'CONFIRMED' && (
          <p className="text-sm">{t.sessionDetail.youAreBooked}</p>
        )}
        {details.status === 'SCHEDULED' && details.myBookingStatus === 'WAITLISTED' && (
          <p className="text-sm">{t.sessionDetail.youAreWaiting}</p>
        )}

        <p className="flex items-center gap-2 text-sm">
          <WhistleIcon className="size-4 text-primary" aria-hidden="true" />
          <span className="text-muted-foreground">{t.sessionDetail.coach}</span>
          <span className="font-medium">{details.coachName}</span>
        </p>

        <SeatsMeter taken={details.seatsTaken} capacity={details.capacity}>
          <div className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
            <p>{t.sessionDetail.seats(details.seatsTaken, details.capacity)}</p>
            {details.waitlistSize > 0 && <p>{t.sessionDetail.onWaitlist(details.waitlistSize)}</p>}
          </div>
        </SeatsMeter>
      </section>

      <SessionNoteCard details={details} onDone={setNotice} />

      <section aria-labelledby={comingId} className="grid gap-3">
        <h2 id={comingId} className="text-lg font-semibold">
          {t.sessionDetail.whoIsComing}
        </h2>
        {details.attendees.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.sessionDetail.nobodyYet}</p>
        ) : (
          <ul aria-labelledby={comingId} className="grid gap-2 sm:grid-cols-2">
            {details.attendees.map((attendee, index) => (
              <li
                // Short names can repeat ("Ana S." twice); the order is the API's booking order.
                key={`${String(index)}-${attendee.name}`}
                className="flex items-center gap-3 surface p-3"
              >
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-primary"
                >
                  {initials(attendee.name)}
                </span>
                <span className="font-medium">{attendee.name}</span>
                {attendee.you && <Badge variant="secondary">{t.sessionDetail.you}</Badge>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}
