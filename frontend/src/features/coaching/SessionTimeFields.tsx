import { TextField } from '@/components/form/TextField';
import { SESSION_MINUTES, type SessionTimeInput, TIME_CONTROLS } from './sessionTime';
import { DateField } from '@/components/form/DateField';
import { t } from '@/i18n';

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
        label={t.reschedule.date}
        required
        value={value.date}
        error={errors?.[TIME_CONTROLS.date]}
        onChange={(day) => {
          onChange({ date: day });
        }}
      />
      <TextField
        id={TIME_CONTROLS.time}
        label={t.reschedule.startTime}
        hint={t.reschedule.lisbonTime}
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
        label={t.reschedule.minutes}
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
