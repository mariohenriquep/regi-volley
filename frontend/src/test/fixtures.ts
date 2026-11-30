import { http, HttpResponse } from 'msw';
import type { components } from '@/api/schema.gen';
import { me, tokenResponse } from './handlers';

type Schemas = components['schemas'];

/** A signed-in member: the start-up refresh succeeds. The token is a fixture, not a credential. */
export const signedIn = http.post('/api/v1/auth/refresh', () =>
  tokenResponse('test-member-token-fixture'),
);

export const SESSION_ID = '33333333-3333-3333-3333-333333333333';
export const BOOKING_ID = '44444444-4444-4444-4444-444444444444';

/** Tuesday 14 July 2026, 20:30-22:00 in Lisbon (summer time, UTC+1). */
export function bookable(overrides: Partial<Schemas['BookableSessionResponse']> = {}) {
  return {
    sessionId: SESSION_ID,
    trainingGroupId: '55555555-5555-5555-5555-555555555555',
    groupName: 'Tuesday evening',
    startsAt: '2026-07-14T19:30:00Z',
    endsAt: '2026-07-14T21:00:00Z',
    bookingOpensAt: '2026-07-07T19:30:00Z',
    freeCancellationUntil: '2026-07-14T13:30:00Z',
    capacity: 12,
    freeSeats: 5,
    waitlistSize: 0,
    ...overrides,
  } satisfies Schemas['BookableSessionResponse'];
}

export function subscription(overrides: Partial<Schemas['SubscriptionView']> = {}) {
  return {
    subscriptionId: '66666666-6666-6666-6666-666666666666',
    planName: 'Pack of 10',
    type: 'PACK',
    startDate: '2026-07-01',
    endDate: '2026-09-29',
    paymentStatus: 'PAID',
    remaining: 7,
    ...overrides,
  } satisfies Schemas['SubscriptionView'];
}

export function myPlan(subscriptions: Schemas['SubscriptionView'][] = [subscription()]) {
  return { asOf: '2026-07-15', subscriptions } satisfies Schemas['MyPlanResponse'];
}

export const planHandler = (subscriptions?: Schemas['SubscriptionView'][]) =>
  http.get('/api/v1/me/plan', () => HttpResponse.json(myPlan(subscriptions)));

export function historyEntry(overrides: Partial<Schemas['HistoryEntryView']> = {}) {
  return {
    sessionId: SESSION_ID,
    trainingGroupId: '55555555-5555-5555-5555-555555555555',
    startsAt: '2026-07-07T19:30:00Z',
    endsAt: '2026-07-07T21:00:00Z',
    bookingId: BOOKING_ID,
    status: 'ATTENDED',
    ...overrides,
  } satisfies Schemas['HistoryEntryView'];
}

type Role = NonNullable<Schemas['MeResponse']['roles']>[number];

/** `GET /me` as the API answers it for a member holding these roles (a plain member when none are given). */
export function meAs(...roles: Role[]) {
  return http.get('/api/v1/me', () =>
    HttpResponse.json({
      ...me,
      roles: roles.length > 0 ? roles : ['MEMBER'],
    } satisfies Schemas['MeResponse']),
  );
}

export const COACHING_URL = '/api/v1/coaching/sessions';

/** A coach's line for Thursday 16 July 2026, 20:30-22:00 in Lisbon: not started, 8 of 12 seats taken, every action open. */
export function coaching(overrides: Partial<Schemas['CoachingSessionResponse']> = {}) {
  return {
    sessionId: SESSION_ID,
    trainingGroupId: '55555555-5555-5555-5555-555555555555',
    groupName: 'Thursday evening',
    venueName: 'Pavilhão Central',
    coachId: '22222222-2222-2222-2222-222222222222',
    startsAt: '2026-07-16T19:30:00Z',
    endsAt: '2026-07-16T21:00:00Z',
    status: 'SCHEDULED',
    capacity: 12,
    confirmedCount: 8,
    waitlistCount: 2,
    attendedCount: 0,
    noShowCount: 0,
    unmarkedCount: 8,
    canMarkAttendance: false,
    canCancel: true,
    canChangeCapacity: true,
    ...overrides,
  } satisfies Schemas['CoachingSessionResponse'];
}

export function rosterEntry(overrides: Partial<Schemas['RosterEntryView']> = {}) {
  return {
    bookingId: BOOKING_ID,
    memberId: '77777777-7777-7777-7777-777777777777',
    memberName: 'Ana Silva',
    status: 'CONFIRMED',
    ...overrides,
  } satisfies Schemas['RosterEntryView'];
}

export function rosterOf(overrides: Partial<Schemas['SessionRosterResponse']> = {}) {
  return {
    sessionId: SESSION_ID,
    trainingGroupId: '55555555-5555-5555-5555-555555555555',
    coachId: '22222222-2222-2222-2222-222222222222',
    startsAt: '2026-07-16T19:30:00Z',
    endsAt: '2026-07-16T21:00:00Z',
    capacity: 12,
    status: 'SCHEDULED',
    coaching: coaching(),
    seats: [rosterEntry()],
    waitlist: [],
    ...overrides,
  } satisfies Schemas['SessionRosterResponse'];
}

export const JOIN_REQUESTS_URL = '/api/v1/join-requests';
export const MEMBERS_URL = '/api/v1/members';
export const LEVELS_URL = '/api/v1/levels';

export const REQUEST_ID = 'b0000000-0000-0000-0000-000000000001';
export const MEMBER_ID = 'c0000000-0000-0000-0000-000000000001';
export const BEGINNER_ID = 'd0000000-0000-0000-0000-000000000001';
export const INTERMEDIATE_ID = 'd0000000-0000-0000-0000-000000000002';

/** A request waiting for a decision. Contact data is made up (example.com, a number that cannot be dialled). */
export function joinRequest(overrides: Partial<Schemas['JoinRequestResponse']> = {}) {
  return {
    id: REQUEST_ID,
    name: 'Rita Visitor',
    email: 'rita@example.com',
    phone: '+351 910 000 001',
    policyVersion: '2026-01',
    status: 'PENDING',
    requestedAt: '2026-07-13T09:15:00Z',
    ...overrides,
  } satisfies Schemas['JoinRequestResponse'];
}

/** One row of the member list. */
export function memberEntry(overrides: Partial<Schemas['MemberListEntryResponse']> = {}) {
  return {
    memberId: MEMBER_ID,
    name: 'Ana Silva',
    email: 'ana@example.com',
    phone: '+351 910 000 002',
    levelId: BEGINNER_ID,
    levelName: 'Beginner',
    roles: ['MEMBER'],
    status: 'ACTIVE',
    accountActivated: true,
    joinedAt: '2026-06-01T10:00:00Z',
    ...overrides,
  } satisfies Schemas['MemberListEntryResponse'];
}

export function memberList(
  members: Schemas['MemberListEntryResponse'][] = [memberEntry()],
  truncated = false,
) {
  return { members, truncated } satisfies Schemas['MemberListResponse'];
}

/** One member in full: contact, level history and the subscription summary. */
export function memberDetail(overrides: Partial<Schemas['MemberDetailResponse']> = {}) {
  return {
    memberId: MEMBER_ID,
    name: 'Ana Silva',
    email: 'ana@example.com',
    phone: '+351 910 000 002',
    levelId: BEGINNER_ID,
    levelName: 'Beginner',
    roles: ['MEMBER'],
    status: 'ACTIVE',
    anonymised: false,
    accountActivated: true,
    joinedAt: '2026-06-01T10:00:00Z',
    levelChanges: [],
    subscriptions: [],
    subscriptionsTruncated: false,
    ...overrides,
  } satisfies Schemas['MemberDetailResponse'];
}

export function subscriptionSummary(
  overrides: Partial<Schemas['MemberSubscriptionView']> = {},
): Schemas['MemberSubscriptionView'] {
  return {
    subscriptionId: '66666666-6666-6666-6666-666666666666',
    planId: '99999999-9999-9999-9999-999999999999',
    planName: 'Pack of 10',
    type: 'PACK',
    startDate: '2026-07-01',
    endDate: '2026-09-29',
    priceCents: 5000,
    paidCents: 5000,
    outstandingCents: 0,
    paymentStatus: 'PAID',
    creditsLeft: 7,
    creditsUsed: 3,
    ...overrides,
  };
}

export function levelsAnswer() {
  return {
    entryLevelId: BEGINNER_ID,
    levels: [
      { id: BEGINNER_ID, name: 'Beginner', rank: 1 },
      { id: INTERMEDIATE_ID, name: 'Intermediate', rank: 2 },
    ],
  } satisfies Schemas['LevelsResponse'];
}

/** The member answer of a role or level change (`MemberResponse`). */
export function memberAnswer(overrides: Partial<Schemas['MemberResponse']> = {}) {
  return {
    id: MEMBER_ID,
    name: 'Ana Silva',
    email: 'ana@example.com',
    phone: '+351 910 000 002',
    levelId: BEGINNER_ID,
    roles: ['MEMBER'],
    status: 'ACTIVE',
    joinedAt: '2026-06-01T10:00:00Z',
    ...overrides,
  } satisfies Schemas['MemberResponse'];
}

export const VENUES_URL = '/api/v1/venues';
export const GROUPS_URL = '/api/v1/training-groups';
export const PLANS_URL = '/api/v1/plans';

export const VENUE_ID = 'e0000000-0000-0000-0000-000000000001';
export const OTHER_VENUE_ID = 'e0000000-0000-0000-0000-000000000002';
export const GROUP_ID = 'f0000000-0000-0000-0000-000000000001';
export const COACH_ID = '22222222-2222-2222-2222-222222222223';
export const PLAN_ID = 'a1000000-0000-0000-0000-000000000001';

/** A row of the venue list. The address is made up. */
export function venueEntry(overrides: Partial<Schemas['VenueEntryResponse']> = {}) {
  return {
    id: VENUE_ID,
    name: 'Pavilhão Central',
    address: 'Rua da Bola 1, Lisbon',
    courts: 2,
    inUseByActiveGroup: false,
    ...overrides,
  } satisfies Schemas['VenueEntryResponse'];
}

/** A row of the training-group list: Tuesday 20:30 for 90 minutes and Thursday 21:00 for 60, 12 seats. */
export function groupEntry(overrides: Partial<Schemas['TrainingGroupEntryResponse']> = {}) {
  return {
    id: GROUP_ID,
    name: 'Tuesday evening',
    status: 'ACTIVE',
    acceptedLevels: [
      { id: BEGINNER_ID, name: 'Beginner' },
      { id: INTERMEDIATE_ID, name: 'Intermediate' },
    ],
    venue: { id: VENUE_ID, name: 'Pavilhão Central' },
    coach: { id: COACH_ID, name: 'Rui Coach' },
    capacity: 12,
    schedule: [
      { dayOfWeek: 'TUESDAY', startTime: '20:30', durationMinutes: 90 },
      { dayOfWeek: 'THURSDAY', startTime: '21:00', durationMinutes: 60 },
    ],
    ...overrides,
  } satisfies Schemas['TrainingGroupEntryResponse'];
}

/** A row of the plan list: a pack of 10 credits, valid 90 days, €50.00, for every level. */
export function planEntry(overrides: Partial<Schemas['PlanEntryResponse']> = {}) {
  return {
    id: PLAN_ID,
    name: 'Pack of 10',
    type: 'PACK',
    priceCents: 5000,
    credits: 10,
    validityDays: 90,
    allowedLevels: [],
    ...overrides,
  } satisfies Schemas['PlanEntryResponse'];
}

export const SUBSCRIPTIONS_URL = '/api/v1/subscriptions';
export const SUBSCRIPTION_ID = '66666666-6666-6666-6666-666666666666';
export const PAYMENT_ID = '77777777-7777-7777-7777-777777777771';

/** A row of the payment-status list: Ana's pack, pending. */
export function subscriptionEntry(
  overrides: Partial<Schemas['SubscriptionPaymentEntryResponse']> = {},
) {
  return {
    subscriptionId: SUBSCRIPTION_ID,
    memberId: MEMBER_ID,
    memberName: 'Ana Silva',
    planId: PLAN_ID,
    type: 'PACK',
    startDate: '2026-11-01',
    endDate: '2027-01-29',
    priceCents: 5000,
    paymentStatus: 'PENDING',
    ...overrides,
  } satisfies Schemas['SubscriptionPaymentEntryResponse'];
}

/** One line of a ledger: a €20.00 cash payment recorded by Rui. */
export function paymentLine(overrides: Partial<Schemas['PaymentLineView']> = {}) {
  return {
    id: PAYMENT_ID,
    amountCents: 2000,
    paidOn: '2026-11-02',
    method: 'CASH',
    recordedAt: '2026-11-02T19:00:00Z',
    recordedBy: '22222222-2222-2222-2222-222222222222',
    recordedByName: 'Rui Costa',
    ...overrides,
  } satisfies Schemas['PaymentLineView'];
}

/** A subscription's ledger: €50.00, €20.00 paid, €30.00 due. */
export function ledgerAnswer(overrides: Partial<Schemas['SubscriptionPaymentsResponse']> = {}) {
  return {
    subscriptionId: SUBSCRIPTION_ID,
    paymentStatus: 'PENDING',
    priceCents: 5000,
    paidCents: 2000,
    outstandingCents: 3000,
    payments: [paymentLine()],
    ...overrides,
  } satisfies Schemas['SubscriptionPaymentsResponse'];
}
