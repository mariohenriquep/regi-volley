import { useId } from 'react';
import { type CoachingSession, sessionLabel } from './model';
import { SessionActions } from './SessionActions';
import { SessionSummary } from './SessionSummary';

/** One session of the staff's week: the summary and the actions the API's flags allow. */
export function CoachingCard({
  session,
  onCancel,
  onChangeSeats,
  onReschedule,
}: {
  session: CoachingSession;
  onCancel: (session: CoachingSession, opener: HTMLElement) => void;
  onChangeSeats: (session: CoachingSession, opener: HTMLElement) => void;
  onReschedule: (session: CoachingSession, opener: HTMLElement) => void;
}) {
  const titleId = useId();
  return (
    <article aria-labelledby={titleId} className="grid gap-3 surface p-4">
      <SessionSummary session={session} titleId={titleId} />
      <SessionActions
        session={session}
        label={sessionLabel(session)}
        onCancel={onCancel}
        onChangeSeats={onChangeSeats}
        onReschedule={onReschedule}
        roster
      />
    </article>
  );
}
