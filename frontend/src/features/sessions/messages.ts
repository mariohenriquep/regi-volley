import type { Cancelled, Placed } from './useSessionMutations';
import { t } from '@/i18n';

/** What the server decided about a booking, in words. Nothing is claimed before the server has answered. */
export function bookedNotice({ status, waitlistPosition }: Placed): string {
  if (status === 'WAITLISTED') {
    return waitlistPosition === undefined
      ? t.sessions.bookedWaitlisted
      : t.sessions.bookedWaitlistedAt(waitlistPosition);
  }
  return t.sessions.bookedConfirmed;
}

/** What the server decided about a cancellation: late or free, credit back or not, and who moved up. */
export function cancelledNotice({ late, creditRefunded, promotedCount }: Cancelled): string {
  const outcome = late
    ? t.sessions.cancelledLate
    : creditRefunded
      ? t.sessions.cancelledRefunded
      : t.sessions.cancelledFree;
  if (promotedCount === 0) return outcome;
  return promotedCount === 1
    ? `${outcome} ${t.sessions.promotedOne}`
    : `${outcome} ${t.sessions.promotedMany(promotedCount)}`;
}
