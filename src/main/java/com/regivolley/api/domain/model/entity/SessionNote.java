package com.regivolley.api.domain.model.entity;

import com.regivolley.api.domain.exception.InvalidSessionNoteException;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.MemberId;
import com.regivolley.api.domain.model.valueobject.SessionId;
import com.regivolley.api.domain.shared.AggregateRoot;
import com.regivolley.api.domain.shared.FieldRules;

import java.time.Clock;
import java.time.Instant;
import java.util.Objects;

/**
 * The message the staff of a session leave for the people coming to it ("bring the white shirt", "we start with a test game"),
 * issue #124. At most one per session, so its identity is the session's. Kept apart from {@link Session} on purpose: writing a
 * note must never race with the bookings for the last seat (architecture.md section 10), so it has its own row and its own version.
 *
 * <p>Who may write it (the session's coach or an administrator) is decided by the use case, from the actor; the note only keeps
 * who wrote it last and when. Immutable: {@link #edit} returns a new note.
 */
public final class SessionNote implements AggregateRoot {

    /** The longest note, after trimming. */
    public static final int MAX_LENGTH = 1000;

    private final SessionId sessionId;
    private final AssociationId associationId;
    private final String text;
    private final MemberId authorId;
    private final Instant updatedAt;
    private final long version;

    /**
     * Checks every invariant. Public for {@code SessionNoteFactory} and this class only; the architecture test pins that.
     *
     * @param text trimmed; blank is refused ({@code note} is required), longer than {@link #MAX_LENGTH} too
     */
    public SessionNote(SessionId sessionId, AssociationId associationId, String text, MemberId authorId, Instant updatedAt,
                       long version) {
        this.sessionId = Objects.requireNonNull(sessionId, "sessionId must not be null");
        this.associationId = Objects.requireNonNull(associationId, "associationId must not be null");
        this.authorId = Objects.requireNonNull(authorId, "authorId must not be null");
        this.updatedAt = Objects.requireNonNull(updatedAt, "updatedAt must not be null");
        if (version < 0) {
            throw new InvalidSessionNoteException("The version must not be negative");
        }
        this.text = FieldRules.requiredText("note", text, MAX_LENGTH);
        this.version = version;
    }

    /** The note rewritten by {@code author} now; same session, same version (the repository moves it on save). */
    public SessionNote edit(String newText, MemberId author, Clock clock) {
        return new SessionNote(sessionId, associationId, newText, author, clock.instant(), version);
    }

    public SessionId sessionId() {
        return sessionId;
    }

    public AssociationId associationId() {
        return associationId;
    }

    public String text() {
        return text;
    }

    public MemberId authorId() {
        return authorId;
    }

    public Instant updatedAt() {
        return updatedAt;
    }

    public long version() {
        return version;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof SessionNote other && sessionId.equals(other.sessionId);
    }

    @Override
    public int hashCode() {
        return sessionId.hashCode();
    }

    @Override
    public String toString() {
        // No text: it is free-form and may mention people.
        return "SessionNote[session=" + sessionId + ", version=" + version + "]";
    }
}
