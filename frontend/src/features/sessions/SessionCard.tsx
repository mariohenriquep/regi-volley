import { useId, useState } from 'react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { SeatsMeter } from '@/components/SeatsMeter';
import { Button } from '@/components/ui/button';
import { durationText } from '@/features/association/schedule';
import { dayHeading, durationMinutes, formatDateTime, formatTime, lisbonDay } from '@/lib/lisbon';
import { cn } from '@/lib/utils';
import type { Session } from './model';
import { t } from '@/i18n';

const action = 'h-11 min-w-28 px-4 text-sm';

/** The sentence a screen reader hears after "Book": which session. */
function sessionLabel({ groupName, startsAt }: Session): string {
  return t.sessions.sessionLabel(groupName, dayHeading(lisbonDay(startsAt)), formatTime(startsAt));
}

/**
 * One session of the week: what it is, how full, when booking opens (as the API says), the member's own status and the
 * one action that fits. Book is always offered when the member has no booking: the API decides whether it is allowed.
 */
export function SessionCard({
  session,
  onBook,
  onCancel,
}: {
  session: Session;
  onBook: (session: Session, opener: HTMLElement) => void;
  onCancel: (session: Session, bookingId: string, opener: HTMLElement) => void;
}) {
  const titleId = useId();
  const [now] = useState(() => Date.now());
  const {
    groupName,
    venueName,
    startsAt,
    endsAt,
    capacity,
    freeSeats,
    waitlistSize,
    myStatus,
    myBookingId,
    waitlistPosition,
  } = session;
  const opensLater =
    session.bookingOpensAt !== undefined && new Date(session.bookingOpensAt).getTime() > now;
  const label = sessionLabel(session);

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        'grid gap-3 surface p-4',
        myStatus !== undefined &&
          'relative overflow-hidden before:absolute before:inset-y-0 before:left-0 before:w-1',
        myStatus === 'CONFIRMED' && 'before:bg-success',
        myStatus === 'WAITLISTED' && 'before:bg-warning',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="grid gap-0.5">
          <h3 id={titleId} className="text-base font-semibold">
            {groupName}
          </h3>
          <p className="text-sm">
            <span className="font-medium">
              {formatTime(startsAt)} – {formatTime(endsAt)}
            </span>{' '}
            <span className="text-muted-foreground">
              {durationText(durationMinutes(startsAt, endsAt))}
            </span>
          </p>
          {venueName && <p className="text-sm text-muted-foreground">{venueName}</p>}
        </div>
        {myStatus === 'CONFIRMED' && <Badge variant="success">{t.sessions.confirmed}</Badge>}
        {myStatus === 'WAITLISTED' && <Badge variant="warning">{t.sessions.waitlisted}</Badge>}
        {myStatus === undefined && freeSeats === 0 && (
          <Badge variant="secondary">{t.sessions.full}</Badge>
        )}
      </div>

      <SeatsMeter taken={capacity - freeSeats} capacity={capacity}>
        <div className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
          <p>{t.sessions.seatsFree(freeSeats, capacity)}</p>
          {waitlistSize > 0 && <p>{t.sessions.onWaitlist(waitlistSize)}</p>}
        </div>
      </SeatsMeter>
      {myStatus === 'WAITLISTED' && waitlistPosition !== undefined && (
        <p className="text-sm font-medium">{t.sessions.waitlistPosition(waitlistPosition)}</p>
      )}
      {opensLater && session.bookingOpensAt !== undefined && (
        <p className="text-sm">{t.sessions.bookingOpens(formatDateTime(session.bookingOpensAt))}</p>
      )}

      <Link
        to={`/sessions/${session.id}`}
        className="w-fit text-sm font-medium text-primary underline underline-offset-4"
      >
        {t.sessionDetail.details}
        <span className="sr-only"> {label}</span>
      </Link>

      {myStatus === undefined && (
        <Button
          className={action}
          onClick={(event) => {
            onBook(session, event.currentTarget);
          }}
        >
          {t.sessions.book}
          <span className="sr-only"> {label}</span>
        </Button>
      )}
      {myStatus !== undefined && myBookingId !== undefined && (
        <Button
          variant="outline"
          className={action}
          onClick={(event) => {
            onCancel(session, myBookingId, event.currentTarget);
          }}
        >
          {t.sessions.cancel}
          <span className="sr-only"> {label}</span>
        </Button>
      )}
    </article>
  );
}
