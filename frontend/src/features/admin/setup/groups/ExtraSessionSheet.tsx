import { useState } from 'react';
import { TextField } from '@/components/form/TextField';
import { SessionTimeFields } from '@/features/coaching/SessionTimeFields';
import {
  readSessionTime,
  type SessionTimeInput,
  TIME_FIELD_MAP,
  TIME_LABELS,
} from '@/features/coaching/sessionTime';
import { FormSheet } from '../FormSheet';
import { wholeNumber, wholeNumberHint } from '../numbers';
import { useFormProblems } from '../useFormProblems';
import { type Group, SEATS } from './model';
import { useAddExtraSession } from './useGroupMutations';

const SEATS_CONTROL = 'session-seats';
const LABELS = { ...TIME_LABELS, [SEATS_CONTROL]: 'Seats' };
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
      title={`Add a session to ${group.name}`}
      description="One session outside the weekly schedule. Members can book it straight away."
      submitLabel="Add session"
      pendingLabel="Adding…"
      pending={add.isPending}
      problems={problems}
      labels={LABELS}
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
        label="Seats"
        hint={`Leave empty to use the group's ${String(group.capacity)} seats.`}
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
