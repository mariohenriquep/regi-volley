import { describe, expect, it } from 'vitest';
import type { Subscription } from '@/features/plan/model';
import type { Session } from '@/features/sessions/model';
import { currentSubscriptions, nextBooking } from './model';

const session = (overrides: Partial<Session>): Session => ({
  id: 's',
  groupName: 'Adults',
  startsAt: '2026-07-14T19:30:00Z',
  endsAt: '2026-07-14T21:00:00Z',
  bookingOpensAt: undefined,
  venueName: undefined,
  freeCancellationUntil: undefined,
  capacity: 12,
  freeSeats: 4,
  waitlistSize: 0,
  myStatus: undefined,
  myBookingId: undefined,
  waitlistPosition: undefined,
  ...overrides,
});

const subscription = (startDate: string, endDate: string): Subscription => ({
  id: `${startDate}-${endDate}`,
  planName: 'Monthly',
  type: 'MONTHLY_UNLIMITED',
  startDate,
  endDate,
  paymentStatus: 'PAID',
  remaining: undefined,
});

describe('nextBooking', () => {
  it('picks the earliest booked session that has not ended, ignoring the ones without a booking', () => {
    // Arrange
    const sessions = [
      session({
        id: 'later',
        startsAt: '2026-07-16T19:30:00Z',
        endsAt: '2026-07-16T21:00:00Z',
        myStatus: 'CONFIRMED',
      }),
      session({ id: 'free', startsAt: '2026-07-15T19:30:00Z', endsAt: '2026-07-15T21:00:00Z' }),
      session({
        id: 'over',
        startsAt: '2026-07-13T19:30:00Z',
        endsAt: '2026-07-13T21:00:00Z',
        myStatus: 'CONFIRMED',
      }),
      session({ id: 'now', myStatus: 'WAITLISTED' }),
    ];

    // Act
    const next = nextBooking(sessions, new Date('2026-07-14T20:00:00Z'));

    // Assert
    expect(next?.id).toBe('now');
  });

  it('finds nothing when no session is booked', () => {
    // Arrange
    const sessions = [session({ id: 'free' })];

    // Act
    const next = nextBooking(sessions, new Date('2026-07-14T08:00:00Z'));

    // Assert
    expect(next).toBeUndefined();
  });
});

describe('currentSubscriptions', () => {
  it('keeps the subscriptions whose period includes today, both ends included', () => {
    // Arrange
    const subscriptions = [
      subscription('2026-07-01', '2026-07-14'),
      subscription('2026-07-15', '2026-08-14'),
      subscription('2026-07-14', '2026-07-31'),
    ];

    // Act
    const current = currentSubscriptions(subscriptions, '2026-07-14');

    // Assert
    expect(current.map(({ id }) => id)).toEqual(['2026-07-01-2026-07-14', '2026-07-14-2026-07-31']);
  });
});
