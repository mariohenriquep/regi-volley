package com.regivolley.api.infrastructure.persistence.mapper;

import com.regivolley.api.domain.factory.SessionNoteFactory;
import com.regivolley.api.domain.model.entity.SessionNote;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.MemberId;
import com.regivolley.api.domain.model.valueobject.SessionId;
import com.regivolley.api.infrastructure.persistence.entity.SessionNoteJpaEntity;

/** Translates a {@link SessionNote} to and from {@link SessionNoteJpaEntity}. */
public final class SessionNotePersistenceMapper {

    private SessionNotePersistenceMapper() {
    }

    /** Rebuilds the aggregate through its factory, which re-checks its invariants. */
    public static SessionNote toDomain(SessionNoteJpaEntity entity) {
        return SessionNoteFactory.reconstitute(new SessionId(entity.getSessionId()), new AssociationId(entity.getAssociationId()),
                entity.getText(), new MemberId(entity.getAuthorId()), entity.getUpdatedAt(),
                entity.getVersion() == null ? 0L : entity.getVersion());
    }

    /** Copies the note onto {@code entity} (new, or loaded and managed). The version stays with the persistence layer. */
    public static void apply(SessionNote note, SessionNoteJpaEntity entity) {
        entity.setSessionId(note.sessionId().value());
        entity.setAssociationId(note.associationId().value());
        entity.setText(note.text());
        entity.setAuthorId(note.authorId().value());
        entity.setUpdatedAt(note.updatedAt());
    }
}
