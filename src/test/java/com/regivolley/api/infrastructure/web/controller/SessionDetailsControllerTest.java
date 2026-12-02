package com.regivolley.api.infrastructure.web.controller;

import com.regivolley.api.application.command.GetSessionDetailsQuery;
import com.regivolley.api.application.command.RemoveSessionNoteCommand;
import com.regivolley.api.application.command.WriteSessionNoteCommand;
import com.regivolley.api.application.result.SessionAttendee;
import com.regivolley.api.application.result.SessionDetails;
import com.regivolley.api.application.result.SessionNoteDetails;
import com.regivolley.api.domain.model.valueobject.BookingId;
import com.regivolley.api.domain.model.valueobject.BookingStatus;
import com.regivolley.api.domain.model.valueobject.SessionId;
import com.regivolley.api.domain.model.valueobject.SessionStatus;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpMethod;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Issue #124 over HTTP: a member opens a session, and its staff write or remove the note. */
class SessionDetailsControllerTest extends AbstractControllerWebTest {

    private static final SessionId SESSION = SessionId.generate();
    private static final Instant START = Instant.parse("2026-12-09T20:00:00Z");

    @Test
    void theDetailShowsTheCoachTheAttendeesByShortNameTheNoteAndNothingPersonal() throws Exception {
        // Arrange
        BookingId mine = BookingId.generate();
        when(getSessionDetailsUseCase.execute(any())).thenReturn(new SessionDetails(SESSION, Optional.of("Wednesday Intermediate"),
                Optional.of("Pavilhao Central"), START, START.plusSeconds(5400), SessionStatus.SCHEDULED, Optional.empty(), 12, 2, 1,
                "Rita Coach", List.of(new SessionAttendee("Ana S.", true), new SessionAttendee("Bruno C.", false)),
                Optional.of(BookingStatus.CONFIRMED), Optional.of(mine),
                Optional.of(new SessionNoteDetails("Bring the white shirt", "Rita Coach", START.minusSeconds(3600))), false));

        // Act
        var result = authenticated(HttpMethod.GET, "/api/v1/sessions/" + SESSION);

        // Assert
        result.andExpect(status().isOk())
                .andExpect(jsonPath("$.sessionId").value(SESSION.value().toString()))
                .andExpect(jsonPath("$.groupName").value("Wednesday Intermediate"))
                .andExpect(jsonPath("$.venueName").value("Pavilhao Central"))
                .andExpect(jsonPath("$.startsAt").value("2026-12-09T20:00:00Z"))
                .andExpect(jsonPath("$.status").value("SCHEDULED"))
                .andExpect(jsonPath("$.capacity").value(12))
                .andExpect(jsonPath("$.seatsTaken").value(2))
                .andExpect(jsonPath("$.waitlistSize").value(1))
                .andExpect(jsonPath("$.coachName").value("Rita Coach"))
                .andExpect(jsonPath("$.attendees[0].name").value("Ana S."))
                .andExpect(jsonPath("$.attendees[0].you").value(true))
                .andExpect(jsonPath("$.attendees[1].name").value("Bruno C."))
                .andExpect(jsonPath("$.attendees[0].memberId").doesNotExist())
                .andExpect(jsonPath("$.attendees[0].email").doesNotExist())
                .andExpect(jsonPath("$.myBookingStatus").value("CONFIRMED"))
                .andExpect(jsonPath("$.myBookingId").value(mine.value().toString()))
                .andExpect(jsonPath("$.note.text").value("Bring the white shirt"))
                .andExpect(jsonPath("$.note.authorName").value("Rita Coach"))
                .andExpect(jsonPath("$.note.updatedAt").value("2026-12-09T19:00:00Z"))
                .andExpect(jsonPath("$.canEditNote").value(false));
        ArgumentCaptor<GetSessionDetailsQuery> query = ArgumentCaptor.forClass(GetSessionDetailsQuery.class);
        verify(getSessionDetailsUseCase).execute(query.capture());
        assertThat(query.getValue().actor()).isEqualTo(expectedActor());
        assertThat(query.getValue().sessionId()).isEqualTo(SESSION);
    }

    @Test
    void writingTheNotePassesTheTextAndAnswersTheStoredNote() throws Exception {
        // Arrange
        when(writeSessionNoteUseCase.execute(any())).thenReturn(new SessionNoteDetails("Bring water", "Rita Coach", START));

        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/sessions/" + SESSION + "/note", "{\"text\":\"Bring water\"}");

        // Assert
        result.andExpect(status().isOk())
                .andExpect(jsonPath("$.text").value("Bring water"))
                .andExpect(jsonPath("$.authorName").value("Rita Coach"));
        ArgumentCaptor<WriteSessionNoteCommand> command = ArgumentCaptor.forClass(WriteSessionNoteCommand.class);
        verify(writeSessionNoteUseCase).execute(command.capture());
        assertThat(command.getValue().actor()).isEqualTo(expectedActor());
        assertThat(command.getValue().sessionId()).isEqualTo(SESSION);
        assertThat(command.getValue().text()).isEqualTo("Bring water");
    }

    @Test
    void anOversizedNoteBodyIs400BeforeTheUseCase() throws Exception {
        // Arrange
        String body = "{\"text\":\"" + "a".repeat(4001) + "\"}";

        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/sessions/" + SESSION + "/note", body);

        // Assert
        result.andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields[0]").value("text"));
        verifyNoInteractions(writeSessionNoteUseCase);
    }

    @Test
    void removingTheNoteIs204() throws Exception {
        // Act
        var result = authenticated(HttpMethod.DELETE, "/api/v1/sessions/" + SESSION + "/note");

        // Assert
        result.andExpect(status().isNoContent());
        ArgumentCaptor<RemoveSessionNoteCommand> command = ArgumentCaptor.forClass(RemoveSessionNoteCommand.class);
        verify(removeSessionNoteUseCase).execute(command.capture());
        assertThat(command.getValue().sessionId()).isEqualTo(SESSION);
    }
}
