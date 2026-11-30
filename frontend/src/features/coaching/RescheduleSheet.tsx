import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { FormSheet } from '@/features/admin/setup/FormSheet';
import { useFormProblems } from '@/features/admin/setup/useFormProblems';
import { dayHeading, durationMinutes, formatTime, lisbonDay } from '@/lib/lisbon';
import type { CoachingSession } from './model';
import { SessionTimeFields } from './SessionTimeFields';
import { readSessionTime, type SessionTimeInput, TIME_FIELD_MAP, TIME_LABELS } from './sessionTime';
import { type SessionRescheduled, useRescheduleSession } from './useCoachingMutations';

/**
 * Moves one session to another day or time. Bookings stay as they are, and everyone booked or waiting is told by email. A time
 * the group already uses, or one that is not in the future, is the API's refusal, shown in the sheet.
 */
export function RescheduleDialog({
  session,
  onClose,
  onRescheduled,
  onCloseAutoFocus,
}: {
  session: CoachingSession | null;
  onClose: () => void;
  onRescheduled: (outcome: SessionRescheduled) => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  return (
    <Dialog
      open={session !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {session && (
        <RescheduleSheet
          key={session.id}
          session={session}
          onClose={onClose}
          onRescheduled={onRescheduled}
          onCloseAutoFocus={onCloseAutoFocus}
        />
      )}
    </Dialog>
  );
}

function RescheduleSheet({
  session,
  onClose,
  onRescheduled,
  onCloseAutoFocus,
}: {
  session: CoachingSession;
  onClose: () => void;
  onRescheduled: (outcome: SessionRescheduled) => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const reschedule = useRescheduleSession();
  const [input, setInput] = useState<SessionTimeInput>({
    date: lisbonDay(session.startsAt),
    time: formatTime(session.startsAt),
    minutes: String(durationMinutes(session.startsAt, session.endsAt)),
  });
  const { problems, fail, clear } = useFormProblems(reschedule.error, TIME_FIELD_MAP);
  const told = session.confirmedCount + session.waitlistCount;

  const submit = () => {
    const { value, missing } = readSessionTime(input);
    if (!value) {
      fail(missing);
      return;
    }
    clear();
    reschedule.mutate(
      { sessionId: session.id, ...value },
      {
        onSuccess: (outcome) => {
          onRescheduled(outcome);
        },
      },
    );
  };

  return (
    <FormSheet
      title="Change the time"
      description={
        <>
          <span className="block font-medium text-foreground">{session.groupName}</span>
          <span className="block">
            Now {dayHeading(lisbonDay(session.startsAt))}, {formatTime(session.startsAt)} –{' '}
            {formatTime(session.endsAt)}
          </span>
        </>
      }
      submitLabel="Save time"
      pendingLabel="Saving…"
      pending={reschedule.isPending}
      problems={problems}
      labels={TIME_LABELS}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <p className="text-sm">
        {told === 0
          ? 'Nobody has booked this session yet.'
          : `Bookings stay as they are. ${told === 1 ? 'The 1 member' : `The ${String(told)} members`} booked or waiting will be emailed the new time.`}
      </p>
      <SessionTimeFields
        value={input}
        errors={problems?.fields}
        onChange={(change) => {
          setInput((current) => ({ ...current, ...change }));
        }}
      />
    </FormSheet>
  );
}
