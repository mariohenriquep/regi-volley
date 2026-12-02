package com.regivolley.api.domain.model.entity;

import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.exception.InvalidSessionNoteException;
import com.regivolley.api.domain.factory.SessionNoteFactory;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.MemberId;
import com.regivolley.api.domain.model.valueobject.SessionId;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

/** Issue #124: the staff's note on a session. */
class SessionNoteTest {

    private static final Instant NOW = Instant.parse("2026-12-02T10:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final SessionId SESSION = SessionId.generate();
    private static final AssociationId ASSOCIATION = AssociationId.generate();
    private static final MemberId COACH = MemberId.generate();

    private static SessionNote note(String text) {
        return SessionNoteFactory.reconstitute(SESSION, ASSOCIATION, text, COACH, NOW, 0);
    }

    @Test
    void keepsTheTrimmedText() {
        // Act
        SessionNote note = note("  Bring water  ");

        // Assert
        assertThat(note.text()).isEqualTo("Bring water");
    }

    @Test
    void aBlankNoteIsRequired() {
        // Act
        InvalidFieldException refused = assertThrows(InvalidFieldException.class, () -> note("  "));

        // Assert
        assertThat(refused.field()).isEqualTo("note");
        assertThat(refused.getMessage()).isEqualTo("The note is required");
    }

    @Test
    void aNoteLongerThanTheLimitIsRefused() {
        // Arrange
        String atLimit = "a".repeat(SessionNote.MAX_LENGTH);

        // Act
        InvalidFieldException refused = assertThrows(InvalidFieldException.class, () -> note(atLimit + "b"));

        // Assert
        assertThat(note(atLimit).text()).hasSize(SessionNote.MAX_LENGTH);
        assertThat(refused.getMessage()).isEqualTo("The note must have at most 1000 characters");
    }

    @Test
    void aNegativeVersionIsADataError() {
        // Act / Assert
        assertThrows(InvalidSessionNoteException.class,
                () -> SessionNoteFactory.reconstitute(SESSION, ASSOCIATION, "x", COACH, NOW, -1));
    }

    @Test
    void editingKeepsTheSessionAndVersionAndRecordsTheNewAuthorAndTime() {
        // Arrange
        SessionNote note = SessionNoteFactory.reconstitute(SESSION, ASSOCIATION, "Old", COACH, NOW.minusSeconds(60), 4);
        MemberId admin = MemberId.generate();

        // Act
        SessionNote edited = note.edit("New", admin, CLOCK);

        // Assert
        assertThat(edited.sessionId()).isEqualTo(SESSION);
        assertThat(edited.associationId()).isEqualTo(ASSOCIATION);
        assertThat(edited.text()).isEqualTo("New");
        assertThat(edited.authorId()).isEqualTo(admin);
        assertThat(edited.updatedAt()).isEqualTo(NOW);
        assertThat(edited.version()).isEqualTo(4);
        assertThat(edited).isEqualTo(note).hasSameHashCodeAs(note);
        assertThat(edited.toString()).doesNotContain("New");
    }
}
