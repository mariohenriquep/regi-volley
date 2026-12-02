package com.regivolley.api.domain.repository;

import com.regivolley.api.domain.exception.SessionNoteModifiedConcurrentlyException;
import com.regivolley.api.domain.model.entity.SessionNote;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.SessionId;

import java.util.Optional;

/** Port for {@link SessionNote} aggregates (issue #124). Every read and delete is scoped to one association (architecture.md section 8). */
public interface SessionNoteRepository {

    /** The note of the session, if its staff wrote one. */
    Optional<SessionNote> findBySession(AssociationId associationId, SessionId sessionId);

    /**
     * Inserts a new note or updates the existing one, and returns it as stored, with its new version.
     *
     * @throws SessionNoteModifiedConcurrentlyException if the stored note is no longer at the version of {@code note} (or a
     *         note was written meanwhile for a new one); nothing is written. Retry in a new transaction.
     */
    SessionNote save(SessionNote note);

    /** Removes the note of the session; nothing happens when it has none. */
    void deleteBySession(AssociationId associationId, SessionId sessionId);
}
