package com.regivolley.api.application.result;

import com.regivolley.api.domain.model.valueobject.BookingId;
import com.regivolley.api.domain.model.valueobject.BookingStatus;
import com.regivolley.api.domain.model.valueobject.SessionId;
import com.regivolley.api.domain.model.valueobject.SessionStatus;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * One session as a member sees it when they open it (issue #124): what and where, the seats, the coach, who holds a seat (short
 * names in booking order; {@code seatsTaken} counts them), how many wait (no names), the caller's own live booking, the staff's note
 * and whether the caller may write it. The names are left out when the group or the venue cannot be found.
 */
public record SessionDetails(SessionId sessionId, Optional<String> groupName, Optional<String> venueName, Instant startsAt,
                             Instant endsAt, SessionStatus status, Optional<String> cancellationReason, int capacity, int seatsTaken,
                             int waitlistSize, String coachName, List<SessionAttendee> attendees,
                             Optional<BookingStatus> myBookingStatus, Optional<BookingId> myBookingId,
                             Optional<SessionNoteDetails> note, boolean canEditNote) {

    public SessionDetails {
        attendees = List.copyOf(attendees);
    }
}
