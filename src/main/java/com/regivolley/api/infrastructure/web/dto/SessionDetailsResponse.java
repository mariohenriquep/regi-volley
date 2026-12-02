package com.regivolley.api.infrastructure.web.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * One session as a member sees it when they open it (issue #124). {@code attendees} are the seat holders in booking order, each a
 * short name ("Ana S.") and whether it is the caller - no id, no contact, no attendance mark; the waitlist is only counted
 * ({@code waitlistSize}). {@code myBookingStatus} / {@code myBookingId} are the caller's live booking (absent when they have none).
 * {@code note} is the staff's note, absent when there is none; {@code canEditNote} says whether the caller may write it (the session's
 * coach or an administrator) - information for the screen, the API decides again on submit.
 */
public record SessionDetailsResponse(UUID sessionId, String groupName, String venueName, Instant startsAt, Instant endsAt,
                                     String status, String cancellationReason, int capacity, int seatsTaken, int waitlistSize,
                                     String coachName, List<SessionAttendeeView> attendees, String myBookingStatus, UUID myBookingId,
                                     SessionNoteResponse note, boolean canEditNote) {

    public record SessionAttendeeView(String name, boolean you) {
    }
}
