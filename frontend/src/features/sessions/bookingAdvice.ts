import { ApiError, type RefusalReason } from '@/api/errors';
import { t } from '@/i18n';

/** What the member can do about a refusal. */
export interface Advice {
  text: string;
  /** The refusal is about the plan: offer the My plan page. */
  planLink?: boolean;
}

/**
 * Every refusal of a booking (or of its cancellation) carries a stable `reason`; the message is the API's explanation
 * and is always shown as it came. This adds what to do next. `Record<RefusalReason, ...>` makes the compiler insist on
 * an entry for every reason in the contract (here and in `t.sessions.advice`), so a reason added to the API breaks the build until it is handled.
 */
const PLAN_LINK: Record<RefusalReason, boolean> = {
  PAYMENT_OVERDUE: true,
  NO_BALANCE: true,
  NO_VALID_SUBSCRIPTION: true,
  PLAN_LEVEL_NOT_ALLOWED: true,
  LEVEL_NOT_ALLOWED: false,
  MEMBER_INACTIVE: false,
  BOOKING_NOT_OPEN: false,
  BOOKING_CLOSED: false,
  OVERLAP: false,
  SESSION_NOT_SCHEDULED: false,
  DUPLICATE_BOOKING: false,
  COACH_OF_SESSION: false,
  CANCELLATION_CLOSED: false,
};

/** A Map for the lookup: the reason is the server's text, and `PLAN_LINK['constructor']` must not find anything. */
const BY_REASON: ReadonlyMap<string, boolean> = new Map(Object.entries(PLAN_LINK));

/** Advice for a refusal; none for another error, no reason, or a reason this version does not know (the message is enough). */
export function adviceFor(error: unknown): Advice | undefined {
  if (!(error instanceof ApiError) || error.reason === undefined) return undefined;
  const planLink = BY_REASON.get(error.reason);
  if (planLink === undefined) return undefined;
  // The text comes from the catalogue (`t.sessions.advice`, keyed by the same reasons) in the active language.
  const text = t.sessions.advice[error.reason];
  return planLink ? { text, planLink } : { text };
}
