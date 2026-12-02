import { t } from '@/i18n';
import { formatDateTime } from '@/lib/lisbon';
import type {
  AttendanceSaved,
  CapacityChanged,
  SessionCancelled,
  SessionRescheduled,
} from './useCoachingMutations';

/** What the API did when a session was cancelled, in its numbers. */
export function cancelledNotice({ bookingsCancelled, creditsRefunded }: SessionCancelled): string {
  return t.cancelSession.done(bookingsCancelled, creditsRefunded);
}

/** What the API did when the seats changed: the new number and how many people moved up from the waitlist. */
export function capacityNotice({ capacity, promotedCount }: CapacityChanged): string {
  return t.seats.done(capacity, promotedCount);
}

/** Where the session went; the API told the members. */
export function rescheduledNotice({ startsAt }: SessionRescheduled): string {
  return t.reschedule.done(startsAt ? formatDateTime(startsAt) : undefined);
}

/** What was saved, and how many members this batch brought to the no-show limit. */
export function attendanceNotice({ attended, noShow, warned }: AttendanceSaved): string {
  return t.attendance.saved(attended, noShow, warned);
}

/** The warning above the reason: who will be told. Waitlisted members are told as well. */
export function cancellationWarning(bookedCount: number): string {
  return bookedCount === 0
    ? t.cancelSession.nobodyBooked
    : t.cancelSession.willBeNotified(bookedCount);
}
