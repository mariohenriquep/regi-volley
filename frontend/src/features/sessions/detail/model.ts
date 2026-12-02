import type { components } from '@/api/schema.gen';
import { isInstant } from '@/lib/dates';

type Schemas = components['schemas'];

/** The API's limit for a session note, after trimming. */
export const MAX_NOTE = 1000;

export interface Attendee {
  name: string;
  /** The caller's own seat. */
  you: boolean;
}

export interface SessionNote {
  text: string;
  authorName: string;
  updatedAt: string;
}

/**
 * One session as a member opens it (issue #124). The generated type marks every field optional, so the response is read
 * once, here, into a type where nothing is missing.
 */
export interface SessionDetails {
  id: string;
  groupName: string | undefined;
  venueName: string | undefined;
  startsAt: string;
  endsAt: string;
  status: string;
  cancellationReason: string | undefined;
  capacity: number;
  seatsTaken: number;
  waitlistSize: number;
  coachName: string;
  attendees: Attendee[];
  /** `CONFIRMED` or `WAITLISTED` when the caller has a live booking. */
  myBookingStatus: string | undefined;
  note: SessionNote | undefined;
  /** Whether the caller may write the note (its coach or an administrator); the API decides again on submit. */
  canEditNote: boolean;
}

export function toNote(raw: Schemas['SessionNoteResponse'] | undefined): SessionNote | undefined {
  if (!raw || typeof raw.text !== 'string' || !isInstant(raw.updatedAt)) return undefined;
  return { text: raw.text, authorName: raw.authorName ?? '', updatedAt: raw.updatedAt };
}

export function toSessionDetails(raw: Schemas['SessionDetailsResponse']): SessionDetails | null {
  const { sessionId, startsAt, endsAt } = raw;
  if (!sessionId || !isInstant(startsAt) || !isInstant(endsAt)) return null;
  return {
    id: sessionId,
    groupName: raw.groupName,
    venueName: raw.venueName,
    startsAt,
    endsAt,
    status: raw.status ?? 'SCHEDULED',
    cancellationReason: raw.cancellationReason,
    capacity: raw.capacity ?? 0,
    seatsTaken: raw.seatsTaken ?? 0,
    waitlistSize: raw.waitlistSize ?? 0,
    coachName: raw.coachName ?? '',
    attendees: (raw.attendees ?? []).flatMap((row) =>
      typeof row.name === 'string' ? [{ name: row.name, you: row.you === true }] : [],
    ),
    myBookingStatus: raw.myBookingStatus,
    note: toNote(raw.note),
    canEditNote: raw.canEditNote === true,
  };
}
