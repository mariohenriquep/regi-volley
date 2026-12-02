import { wholeNumber, wholeNumberHint } from '@/features/admin/setup/numbers';
import { t } from '@/i18n';

/** The API's limits for the length of one session (`RescheduleSessionRequest`, `ExtraSessionRequest`). */
export const SESSION_MINUTES = { min: 1, max: 240 } as const;

/** The control ids of the three fields, shared by the error summary and the API's field names. */
export const TIME_CONTROLS = {
  date: 'session-date',
  time: 'session-time',
  minutes: 'session-minutes',
} as const;

/** Read when rendering, so the error summary follows the active language. */
export const timeLabels = (): Record<string, string> => ({
  [TIME_CONTROLS.date]: t.reschedule.date,
  [TIME_CONTROLS.time]: t.reschedule.startTime,
  [TIME_CONTROLS.minutes]: t.reschedule.minutes,
});

/** A 400 names the request property and a 422 the rule's field: both meet on the same control. */
export const TIME_FIELD_MAP = {
  date: TIME_CONTROLS.date,
  starttime: TIME_CONTROLS.time,
  durationminutes: TIME_CONTROLS.minutes,
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface SessionTimeInput {
  date: string;
  time: string;
  minutes: string;
}

export interface SessionTime {
  date: string;
  startTime: string;
  durationMinutes: number;
}

/**
 * Reads the three fields as typed. A date in the past is the API's to refuse (its clock, in Lisbon time), so only the shape
 * is checked here.
 */
export function readSessionTime(input: SessionTimeInput): {
  value: SessionTime | null;
  missing: Record<string, string>;
} {
  const missing: Record<string, string> = {};
  if (!DAY.test(input.date)) missing[TIME_CONTROLS.date] = t.reschedule.enterDate;
  if (!TIME.test(input.time)) missing[TIME_CONTROLS.time] = t.reschedule.enterTime;
  const minutes = wholeNumber(input.minutes, SESSION_MINUTES.min, SESSION_MINUTES.max);
  if (minutes === null) {
    missing[TIME_CONTROLS.minutes] = wholeNumberHint(SESSION_MINUTES.min, SESSION_MINUTES.max);
  }
  if (Object.keys(missing).length > 0 || minutes === null) return { value: null, missing };
  return {
    value: { date: input.date, startTime: input.time, durationMinutes: minutes },
    missing,
  };
}
