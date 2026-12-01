import { useState } from 'react';
import { TextField } from '@/components/form/TextField';
import { SessionTimeFields } from '@/features/coaching/SessionTimeFields';
import {
  readSessionTime,
  type SessionTimeInput,
  TIME_FIELD_MAP,
  timeLabels,
} from '@/features/coaching/sessionTime';
import { FormSheet } from '../FormSheet';
import { wholeNumber, wholeNumberHint } from '../numbers';
import { useFormProblems } from '../useFormProblems';
import { type Group, SEATS } from './model';
import { useAddExtraSession } from './useGroupMutations';
import { t } from '@/i18n';

const SEATS_CONTROL = 'session-seats';
const labels = () => ({ ...timeLabels(), [SEATS_CONTROL]: t.groups.seats });
const FIELD_MAP = { ...TIME_FIELD_MAP, capacity: SEATS_CONTROL };

/**
 * Adds one session to a group outside its weekly schedule: a friendly, a make-up session, a holiday week. It is open to
 * bookings like any other. A time the group already uses, or one that is not in the future, is the API's refusal.
 */
export function ExtraSessionSheet({
  group,
  onAdded,
  onClose,
  onCloseAutoFocus,
}: {
  group: Group;
  onAdded: (startsAt: string | undefined) => void;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const add = useAddExtraSession();
  const [input, setInput] = useState<SessionTimeInput>({
    date: '',
    time: group.schedule[0]?.startTime.slice(0, 5) ?? '',
    minutes: String(group.schedule[0]?.durationMinutes ?? 90),
  });
  const [seats, setSeats] = useState('');
  const { problems, fail, clear } = useFormProblems(add.error, FIELD_MAP);

  const submit = () => {
    const { value, missing } = readSessionTime(input);
    const capacity = seats.trim() === '' ? undefined : wholeNumber(seats, SEATS.min, SEATS.max);
    if (capacity === null) missing[SEATS_CONTROL] = wholeNumberHint(SEATS.min, SEATS.max);
    if (!value || capacity === null) {
      fail(missing);
      return;
    }
    clear();
    add.mutate(
      { groupId: group.id, body: { ...value, capacity } },
      {
        onSuccess: (startsAt) => {
          onAdded(startsAt);
        },
      },
    );
  };

  return (
    <FormSheet
      title={t.groups.extraTitle(group.name)}
      description={t.groups.extraBody}
      submitLabel={t.groups.addSession}
      pendingLabel={t.setup.adding}
      pending={add.isPending}
      problems={problems}
      labels={labels()}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <SessionTimeFields
        value={input}
        errors={problems?.fields}
        onChange={(change) => {
          setInput((current) => ({ ...current, ...change }));
        }}
      />
      <TextField
        id={SEATS_CONTROL}
        label={t.groups.seats}
        hint={t.groups.extraSeatsHint(group.capacity)}
        type="number"
        inputMode="numeric"
        min={SEATS.min}
        max={SEATS.max}
        value={seats}
        error={problems?.fields[SEATS_CONTROL]}
        onChange={(event) => {
          setSeats(event.target.value);
        }}
      />
    </FormSheet>
  );
}
