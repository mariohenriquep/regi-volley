import { TextField } from '@/components/form/TextField';
import { SESSION_MINUTES, type SessionTimeInput, TIME_CONTROLS } from './sessionTime';
import { DateField } from '@/components/form/DateField';

/** Date, start time (Lisbon) and length of one session, with the errors of the last attempt. */
export function SessionTimeFields({
  value,
  errors,
  onChange,
}: {
  value: SessionTimeInput;
  errors: Record<string, string> | undefined;
  onChange: (change: Partial<SessionTimeInput>) => void;
}) {
  return (
    <>
      <DateField
        id={TIME_CONTROLS.date}
        label="Date"
        required
        value={value.date}
        error={errors?.[TIME_CONTROLS.date]}
        onChange={(day) => {
          onChange({ date: day });
        }}
      />
      <TextField
        id={TIME_CONTROLS.time}
        label="Start time"
        hint="Lisbon time."
        type="time"
        required
        value={value.time}
        error={errors?.[TIME_CONTROLS.time]}
        onChange={(event) => {
          onChange({ time: event.target.value });
        }}
      />
      <TextField
        id={TIME_CONTROLS.minutes}
        label="Length in minutes"
        type="number"
        inputMode="numeric"
        min={SESSION_MINUTES.min}
        max={SESSION_MINUTES.max}
        required
        value={value.minutes}
        error={errors?.[TIME_CONTROLS.minutes]}
        onChange={(event) => {
          onChange({ minutes: event.target.value });
        }}
      />
    </>
  );
}
