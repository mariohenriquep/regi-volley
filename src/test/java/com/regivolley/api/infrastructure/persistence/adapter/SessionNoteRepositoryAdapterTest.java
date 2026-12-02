package com.regivolley.api.infrastructure.persistence.adapter;

import com.regivolley.api.domain.exception.SessionNoteModifiedConcurrentlyException;
import com.regivolley.api.domain.factory.SessionNoteFactory;
import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.model.entity.SessionNote;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.MemberId;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.SessionNoteRepository;
import com.regivolley.api.domain.repository.SessionRepository;
import com.regivolley.api.infrastructure.AbstractPostgresIntegrationTest;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

import static com.regivolley.api.infrastructure.persistence.adapter.Fixtures.CLOCK;
import static com.regivolley.api.infrastructure.persistence.adapter.Fixtures.SESSION_START;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

/** Session notes (issue #124): round trip, optimistic lock, removal, tenant isolation and the database backstops. */
@PersistenceTest
class SessionNoteRepositoryAdapterTest extends AbstractPostgresIntegrationTest {

    @Autowired
    private SessionNoteRepository notes;
    @Autowired
    private SessionRepository sessions;
    @Autowired
    private AssociationRepository associations;
    @Autowired
    private EntityManager entityManager;
    @Autowired
    private JdbcTemplate jdbc;

    private Session newSession() {
        AssociationId association = associations.save(Fixtures.association()).id();
        return sessions.save(Fixtures.session(association, SESSION_START, 12));
    }

    private void flushAndClear() {
        entityManager.flush();
        entityManager.clear();
    }

    @Test
    void aNewNoteComesBackWithAllItsFields() {
        // Arrange
        Session session = newSession();
        SessionNote note = SessionNoteFactory.write(session, "Bring the white shirt", session.coachId(), CLOCK);

        // Act
        notes.save(note);
        flushAndClear();
        SessionNote loaded = notes.findBySession(session.associationId(), session.id()).orElseThrow();

        // Assert
        assertThat(loaded).usingRecursiveComparison().isEqualTo(note);
    }

    @Test
    void rewritingUpdatesInPlaceAndMovesTheVersionByOne() {
        // Arrange
        Session session = newSession();
        SessionNote stored = notes.save(SessionNoteFactory.write(session, "First", session.coachId(), CLOCK));
        flushAndClear();
        MemberId admin = MemberId.generate();

        // Act
        SessionNote rewritten = notes.save(stored.edit("Second", admin, CLOCK));
        flushAndClear();

        // Assert
        SessionNote loaded = notes.findBySession(session.associationId(), session.id()).orElseThrow();
        assertThat(rewritten.version()).isEqualTo(stored.version() + 1);
        assertThat(loaded.text()).isEqualTo("Second");
        assertThat(loaded.authorId()).isEqualTo(admin);
        assertThat(loaded.version()).isEqualTo(rewritten.version());
    }

    @Test
    void aStaleVersionIsAConflictAndWritesNothing() {
        // Arrange
        Session session = newSession();
        SessionNote stored = notes.save(SessionNoteFactory.write(session, "First", session.coachId(), CLOCK));
        notes.save(stored.edit("Winner", session.coachId(), CLOCK));
        flushAndClear();

        // Act / Assert
        assertThrows(SessionNoteModifiedConcurrentlyException.class, () -> notes.save(stored.edit("Loser", session.coachId(), CLOCK)));
        assertThat(notes.findBySession(session.associationId(), session.id()).orElseThrow().text()).isEqualTo("Winner");
    }

    @Test
    void removingDeletesTheNoteAndRemovingNothingIsFine() {
        // Arrange
        Session session = newSession();
        notes.save(SessionNoteFactory.write(session, "Bye", session.coachId(), CLOCK));
        flushAndClear();

        // Act
        notes.deleteBySession(session.associationId(), session.id());
        notes.deleteBySession(session.associationId(), session.id());
        flushAndClear();

        // Assert
        assertThat(notes.findBySession(session.associationId(), session.id())).isEmpty();
    }

    @Test
    void anotherAssociationNeitherReadsNorRemovesTheNote() {
        // Arrange
        Session session = newSession();
        notes.save(SessionNoteFactory.write(session, "Ours", session.coachId(), CLOCK));
        flushAndClear();
        AssociationId other = associations.save(Fixtures.association()).id();

        // Act
        notes.deleteBySession(other, session.id());
        flushAndClear();

        // Assert
        assertThat(notes.findBySession(other, session.id())).isEmpty();
        assertThat(notes.findBySession(session.associationId(), session.id())).isPresent();
    }

    @Test
    void theDatabaseRefusesANoteForASessionOfAnotherAssociation() {
        // Arrange
        Session session = newSession();
        AssociationId other = associations.save(Fixtures.association()).id();
        flushAndClear();

        // Act / Assert
        assertThrows(DataIntegrityViolationException.class, () -> jdbc.update(
                "insert into session_notes (session_id, association_id, text, author_id, updated_at, version) "
                        + "values (?, ?, 'x', ?, now(), 0)", session.id().value(), other.value(), session.coachId().value()));
    }
}
