package com.regivolley.api.infrastructure.web.mapper;

import com.regivolley.api.application.command.Actor;
import com.regivolley.api.application.command.GetSessionDetailsQuery;
import com.regivolley.api.application.command.RemoveSessionNoteCommand;
import com.regivolley.api.application.command.WriteSessionNoteCommand;
import com.regivolley.api.application.result.SessionAttendee;
import com.regivolley.api.application.result.SessionDetails;
import com.regivolley.api.application.result.SessionNoteDetails;
import com.regivolley.api.domain.model.valueobject.BookingId;
import com.regivolley.api.domain.model.valueobject.BookingStatus;
import com.regivolley.api.domain.model.valueobject.SessionId;
import com.regivolley.api.infrastructure.web.dto.SessionDetailsResponse;
import com.regivolley.api.infrastructure.web.dto.SessionNoteRequest;
import com.regivolley.api.infrastructure.web.dto.SessionNoteResponse;

import java.util.UUID;

/** A session as a member opens it, and the note its staff write on it (issue #124). */
public final class SessionDetailsWebMapper {

    private SessionDetailsWebMapper() {
    }

    public static GetSessionDetailsQuery detailsQuery(Actor actor, UUID sessionId) {
        return new GetSessionDetailsQuery(actor, SessionId.of(sessionId));
    }

    public static WriteSessionNoteCommand writeNoteCommand(Actor actor, UUID sessionId, SessionNoteRequest body) {
        return new WriteSessionNoteCommand(actor, SessionId.of(sessionId), body.text());
    }

    public static RemoveSessionNoteCommand removeNoteCommand(Actor actor, UUID sessionId) {
        return new RemoveSessionNoteCommand(actor, SessionId.of(sessionId));
    }

    public static SessionDetailsResponse toResponse(SessionDetails details) {
        return new SessionDetailsResponse(details.sessionId().value(), details.groupName().orElse(null),
                details.venueName().orElse(null), details.startsAt(), details.endsAt(), details.status().name(),
                details.cancellationReason().orElse(null), details.capacity(), details.seatsTaken(), details.waitlistSize(),
                details.coachName(), details.attendees().stream().map(SessionDetailsWebMapper::toView).toList(),
                details.myBookingStatus().map(BookingStatus::name).orElse(null),
                details.myBookingId().map(BookingId::value).orElse(null),
                details.note().map(SessionDetailsWebMapper::toResponse).orElse(null), details.canEditNote());
    }

    public static SessionNoteResponse toResponse(SessionNoteDetails note) {
        return new SessionNoteResponse(note.text(), note.authorName(), note.updatedAt());
    }

    private static SessionDetailsResponse.SessionAttendeeView toView(SessionAttendee attendee) {
        return new SessionDetailsResponse.SessionAttendeeView(attendee.name(), attendee.you());
    }
}
