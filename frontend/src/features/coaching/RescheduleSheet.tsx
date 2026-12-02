import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { FormSheet } from '@/features/admin/setup/FormSheet';
import { useFormProblems } from '@/features/admin/setup/useFormProblems';
import { dayHeading, durationMinutes, formatTime, lisbonDay } from '@/lib/lisbon';
import type { CoachingSession } from './model';
import { SessionTimeFields } from './SessionTimeFields';
import { readSessionTime, type SessionTimeInput, TIME_FIELD_MAP, timeLabels } from './sessionTime';
import { type SessionRescheduled, useRescheduleSession } from './useCoachingMutations';
import { t } from '@/i18n';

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
      title={t.reschedule.title}
      description={
        <>
          <span className="block font-medium text-foreground">{session.groupName}</span>
          <span className="block">
            {t.reschedule.now(
              `${dayHeading(lisbonDay(session.startsAt))}, ${formatTime(session.startsAt)} – ${formatTime(session.endsAt)}`,
            )}
          </span>
        </>
      }
      submitLabel={t.reschedule.save}
      pendingLabel={t.reschedule.saving}
      pending={reschedule.isPending}
      problems={problems}
      labels={timeLabels()}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <p className="text-sm">{told === 0 ? t.reschedule.nobodyBooked : t.reschedule.told(told)}</p>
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
