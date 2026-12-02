import type { Subscription } from '@/features/plan/model';
import type { Session } from '@/features/sessions/model';

/** The member's next booked session (confirmed or waitlisted) that has not ended yet, the earliest first. */
export function nextBooking(sessions: readonly Session[], now: Date): Session | undefined {
  return sessions
    .filter(({ myStatus, endsAt }) => myStatus !== undefined && new Date(endsAt) > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
}

/** The subscriptions that cover `today` (a Lisbon day), in the order the API listed them. */
export function currentSubscriptions(
  subscriptions: readonly Subscription[],
  today: string,
): Subscription[] {
  return subscriptions.filter(({ startDate, endDate }) => startDate <= today && today <= endDate);
}
