package com.regivolley.api.infrastructure.persistence.adapter;

import com.regivolley.api.domain.exception.SessionNoteModifiedConcurrentlyException;
import com.regivolley.api.domain.model.entity.SessionNote;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.SessionId;
import com.regivolley.api.domain.repository.SessionNoteRepository;
import com.regivolley.api.infrastructure.persistence.entity.SessionNoteJpaEntity;
import com.regivolley.api.infrastructure.persistence.mapper.SessionNotePersistenceMapper;
import jakarta.persistence.EntityManager;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/**
 * {@link SessionNoteRepository} on Spring Data JPA; every save of an existing note moves its version forward by one. Two staff
 * members writing the first note of a session at once: the second insert hits the primary key and is a conflict, like any race.
 */
@Component
public class SessionNoteRepositoryAdapter implements SessionNoteRepository {

    private final SessionNoteJpaRepository notes;
    private final EntityManager entityManager;

    public SessionNoteRepositoryAdapter(SessionNoteJpaRepository notes, EntityManager entityManager) {
        this.notes = notes;
        this.entityManager = entityManager;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<SessionNote> findBySession(AssociationId associationId, SessionId sessionId) {
        return notes.findBySessionIdAndAssociationId(sessionId.value(), associationId.value())
                .map(SessionNotePersistenceMapper::toDomain);
    }

    @Override
    @Transactional
    public SessionNote save(SessionNote note) {
        try {
            return WriteSupport.translatingConflicts(() -> SessionNotePersistenceMapper.toDomain(
                    WriteSupport.write(notes, entityManager,
                            notes.findForUpdateBySessionIdAndAssociationId(note.sessionId().value(), note.associationId().value()),
                            note.version(), SessionNoteJpaEntity::new,
                            entity -> SessionNotePersistenceMapper.apply(note, entity),
                            SessionNoteJpaEntity::getVersion, () -> conflict(note))),
                    () -> conflict(note));
        } catch (DataIntegrityViolationException e) {
            SessionNoteModifiedConcurrentlyException conflict = conflict(note);
            conflict.initCause(e);
            throw conflict;
        }
    }

    @Override
    @Transactional
    public void deleteBySession(AssociationId associationId, SessionId sessionId) {
        notes.deleteBySessionAndAssociation(sessionId.value(), associationId.value());
    }

    private static SessionNoteModifiedConcurrentlyException conflict(SessionNote note) {
        return new SessionNoteModifiedConcurrentlyException(note.sessionId());
    }
}
