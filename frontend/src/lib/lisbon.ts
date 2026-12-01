/**
 * Everything the app shows about time is Europe/Lisbon wall-clock time, whatever the device's time zone (docs/requirements.md,
 * NFR "Fuso horário"). The API sends UTC instants; they are formatted here with an explicit `timeZone`, never with the
 * device's. A calendar day is an ISO `YYYY-MM-DD` string: day arithmetic is done on UTC dates at midday, so it cannot be
 * moved by the device's time zone or by a Lisbon clock change.
 */
import { currentLocale, currentTag } from '@/i18n';

const ZONE = 'Europe/Lisbon';

type Part = Intl.DateTimeFormatPartTypes;

function parts(formatter: Intl.DateTimeFormat, instant: Date): Partial<Record<Part, string>> {
  const result: Partial<Record<Part, string>> = {};
  for (const part of formatter.formatToParts(instant)) result[part.type] = part.value;
  return result;
}

/**
 * The numeric formatters (calendar day, 24 h clock) are fixed to en-GB: their parts are reassembled into ISO, `dd/mm/yyyy`
 * and `HH:mm`, whatever the language. Only the weekday is a word and follows the active language, one formatter per
 * language and length, created on first use.
 */
const calendar = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const weekdays = new Map<string, Intl.DateTimeFormat>();

function weekday(instant: Date, length: 'short' | 'long'): string {
  const key = `${currentTag()}/${length}`;
  let formatter = weekdays.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(currentTag(), { timeZone: ZONE, weekday: length });
    weekdays.set(key, formatter);
  }
  return formatter.format(instant);
}

const portuguese = () => currentLocale() === 'pt';

/** "terça-feira" -> "Terça-feira": Portuguese writes weekdays in lower case, but a heading starts with a capital. */
function capitalised(text: string): string {
  return text.charAt(0).toLocaleUpperCase('pt-PT') + text.slice(1);
}

/** `dd/mm/yyyy` of an instant's Lisbon day: every date the app shows is written this way, in both languages. */
function numericDate(instant: Date): string {
  const { year, month, day } = parts(calendar, instant);
  return `${day ?? ''}/${month ?? ''}/${year ?? ''}`;
}

/** The Lisbon calendar day (`YYYY-MM-DD`) of an instant. */
export function lisbonDay(instant: string | Date): string {
  const { year, month, day } = parts(calendar, new Date(instant));
  return `${year ?? ''}-${month ?? ''}-${day ?? ''}`;
}

/** The Lisbon wall-clock time (`HH:mm`, 24 h) of an instant. */
export function formatTime(instant: string | Date): string {
  const { hour, minute } = parts(clock, new Date(instant));
  return `${hour ?? ''}:${minute ?? ''}`;
}

/** "Tue 14/07/2026, 20:30" (Portuguese: "terça 14/07/2026, 20:30") in Lisbon time. */
export function formatDateTime(instant: string | Date): string {
  const date = new Date(instant);
  return `${weekday(date, 'short')} ${numericDate(date)}, ${formatTime(date)}`;
}

function atMidday(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

/** "Tuesday 14/07/2026" (Portuguese: "Terça-feira, 14/07/2026") for a calendar day. */
export function dayHeading(day: string): string {
  const date = atMidday(day);
  return portuguese()
    ? `${capitalised(weekday(date, 'long'))}, ${numericDate(date)}`
    : `${weekday(date, 'long')} ${numericDate(date)}`;
}

/** Calendar-day arithmetic (no clock changes involved). */
export function addDays(day: string, days: number): string {
  const moved = atMidday(day);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}

/** The Monday of the week a calendar day belongs to (weeks run Monday to Sunday, as the API's do). */
export function mondayOf(day: string): string {
  const sinceMonday = (atMidday(day).getUTCDay() + 6) % 7;
  return addDays(day, -sinceMonday);
}

export function durationMinutes(startsAt: string, endsAt: string): number {
  return Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60_000);
}

/** "13/07/2026 – 19/07/2026" for the week starting on `monday`. */
export function weekRange(monday: string): string {
  return `${formatDay(monday)} – ${formatDay(addDays(monday, 6))}`;
}

/** "01/07/2026" for a calendar day (a subscription's start or end date, a payment day). */
export function formatDay(day: string): string {
  return numericDate(atMidday(day));
}
