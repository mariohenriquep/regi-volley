package com.regivolley.api.domain.factory;

import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.model.entity.SessionNote;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.MemberId;
import com.regivolley.api.domain.model.valueobject.SessionId;

import java.time.Clock;
import java.time.Instant;
import java.util.Objects;

/**
 * Creates and reconstitutes {@link SessionNote}s: the only place a note is born. {@link SessionNote}'s constructor checks every
 * invariant. Stateless, so its methods are static.
 */
public final class SessionNoteFactory {

    private SessionNoteFactory() {
    }

    /** The first note of {@code session}, written by {@code author} now, at version 0. It belongs to the session's association. */
    public static SessionNote write(Session session, String text, MemberId author, Clock clock) {
        Objects.requireNonNull(session, "session must not be null");
        return new SessionNote(session.id(), session.associationId(), text, author, clock.instant(), 0L);
    }

    /** Rebuilds a note from persisted data. */
    public static SessionNote reconstitute(SessionId sessionId, AssociationId associationId, String text, MemberId authorId,
                                           Instant updatedAt, long version) {
        return new SessionNote(sessionId, associationId, text, authorId, updatedAt, version);
    }
}
