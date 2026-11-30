package com.regivolley.api.infrastructure.web.controller;

import com.regivolley.api.application.command.CancelEventCommand;
import com.regivolley.api.application.command.EditEventCommand;
import com.regivolley.api.application.command.ListPublicEventsQuery;
import com.regivolley.api.application.command.PublishEventCommand;
import com.regivolley.api.application.result.PublicEvent;
import com.regivolley.api.domain.exception.EventClosedException;
import com.regivolley.api.domain.exception.EventNotFoundException;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.factory.EventFactory;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.valueobject.District;
import com.regivolley.api.domain.model.valueobject.EventRegistration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpMethod;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** US-25 and US-26 over HTTP: an association's events, and the public list of every association's. */
class EventControllerTest extends AbstractControllerWebTest {

    private static final String BODY = "{\"title\":\"Autumn tournament\",\"date\":\"2026-11-14\",\"startTime\":\"10:00\","
            + "\"endTime\":\"18:00\",\"location\":\"Pavilhão Central\",\"district\":\"lisboa\",\"description\":\"Teams of six\","
            + "\"registrationLink\":\"https://example.org/autumn\"}";

    private Association other;
    private Event event;

    @BeforeEach
    void setUpDomain() {
        other = WebFixtures.association();
        event = EventFactory.publish(other.id(), "Autumn tournament", Instant.parse("2026-11-14T10:00:00Z"),
                Instant.parse("2026-11-14T18:00:00Z"), "Pavilhão Central", District.LISBOA, "Teams of six",
                EventRegistration.of(null, "events@example.org"), WebFixtures.CLOCK);
    }

    @Test
    void publishingAnswers201WithTheEvent() throws Exception {
        // Arrange
        when(publishEventUseCase.execute(any())).thenReturn(event);

        // Act
        var result = authenticated(HttpMethod.POST, "/api/v1/events", BODY);

        // Assert
        result.andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(event.id().value().toString()))
                .andExpect(jsonPath("$.startsAt").value("2026-11-14T10:00:00Z"))
                .andExpect(jsonPath("$.district").value("LISBOA"))
                .andExpect(jsonPath("$.districtName").value("Lisboa"))
                .andExpect(jsonPath("$.registrationEmail").value("events@example.org"))
                .andExpect(jsonPath("$.registrationLink").doesNotExist())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));
        ArgumentCaptor<PublishEventCommand> command = ArgumentCaptor.forClass(PublishEventCommand.class);
        verify(publishEventUseCase).execute(command.capture());
        assertThat(command.getValue().actor()).isEqualTo(expectedActor());
        assertThat(command.getValue().details().date()).isEqualTo(LocalDate.of(2026, 11, 14));
        assertThat(command.getValue().details().startTime()).isEqualTo(LocalTime.of(10, 0));
        assertThat(command.getValue().details().district()).isEqualTo(District.LISBOA);
        assertThat(command.getValue().details().registrationLink()).isEqualTo("https://example.org/autumn");
    }

    @Test
    void anEventWithoutTitleDateTimesLocationOrDistrictIs400() throws Exception {
        // Arrange
        String body = "{\"title\":\"\",\"location\":\"\"}";

        // Act
        var result = authenticated(HttpMethod.POST, "/api/v1/events", body);

        // Assert
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields[?(@ == 'title')]").exists())
                .andExpect(jsonPath("$.fields[?(@ == 'date')]").exists())
                .andExpect(jsonPath("$.fields[?(@ == 'startTime')]").exists())
                .andExpect(jsonPath("$.fields[?(@ == 'endTime')]").exists())
                .andExpect(jsonPath("$.fields[?(@ == 'location')]").exists())
                .andExpect(jsonPath("$.fields[?(@ == 'district')]").exists());
        verifyNoInteractions(publishEventUseCase);
    }

    @Test
    void aDistrictThatIsNotOneOfTheListIs422OnTheDistrict() throws Exception {
        // Arrange
        String body = BODY.replace("\"lisboa\"", "\"Gotham\"");

        // Act
        var result = authenticated(HttpMethod.POST, "/api/v1/events", body);

        // Assert
        result.andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.fields[0]").value("district"))
                .andExpect(jsonPath("$.message").value("Choose a district from the list"));
        verifyNoInteractions(publishEventUseCase);
    }

    @Test
    void aRuleOfTheEventIsShownOnItsField() throws Exception {
        // Arrange
        when(publishEventUseCase.execute(any())).thenThrow(new InvalidFieldException("registration",
                "Give either a registration link or an email address, not both"));

        // Act
        var result = authenticated(HttpMethod.POST, "/api/v1/events", BODY);

        // Assert
        result.andExpect(status().isUnprocessableContent()).andExpect(jsonPath("$.fields[0]").value("registration"));
    }

    @Test
    void editingSendsThePathIdAndAnswersTheEvent() throws Exception {
        // Arrange
        when(editEventUseCase.execute(any())).thenReturn(event);

        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/events/" + event.id(), BODY);

        // Assert
        result.andExpect(status().isOk()).andExpect(jsonPath("$.title").value("Autumn tournament"));
        ArgumentCaptor<EditEventCommand> command = ArgumentCaptor.forClass(EditEventCommand.class);
        verify(editEventUseCase).execute(command.capture());
        assertThat(command.getValue().eventId()).isEqualTo(event.id());
    }

    @Test
    void anEventOfAnotherAssociationIs404() throws Exception {
        // Arrange
        when(editEventUseCase.execute(any())).thenThrow(new EventNotFoundException(event.id()));

        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/events/" + event.id(), BODY);

        // Assert
        result.andExpect(status().isNotFound());
    }

    @Test
    void cancellingAnswersTheCancelledEvent() throws Exception {
        // Arrange
        when(cancelEventUseCase.execute(any())).thenReturn(event.cancel(WebFixtures.CLOCK));

        // Act
        var result = authenticated(HttpMethod.POST, "/api/v1/events/" + event.id() + "/cancellation");

        // Assert
        result.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
        ArgumentCaptor<CancelEventCommand> command = ArgumentCaptor.forClass(CancelEventCommand.class);
        verify(cancelEventUseCase).execute(command.capture());
        assertThat(command.getValue().eventId()).isEqualTo(event.id());
    }

    @Test
    void aClosedEventIs422() throws Exception {
        // Arrange
        when(cancelEventUseCase.execute(any())).thenThrow(new EventClosedException("An event that is over cannot be cancelled"));

        // Act
        var result = authenticated(HttpMethod.POST, "/api/v1/events/" + event.id() + "/cancellation");

        // Assert
        result.andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.message").value("An event that is over cannot be cancelled"));
    }

    @Test
    void theAdministratorsListLeavesOutWhatIsNotThere() throws Exception {
        // Arrange
        Event bare = EventFactory.publish(other.id(), "Party", Instant.parse("2026-11-20T20:00:00Z"),
                Instant.parse("2026-11-20T23:00:00Z"), "Bar", District.PORTO, null,
                EventRegistration.of("https://example.org/party", null), WebFixtures.CLOCK);
        when(listEventsUseCase.execute(any())).thenReturn(List.of(event, bare));

        // Act
        var result = authenticated(HttpMethod.GET, "/api/v1/events");

        // Assert
        result.andExpect(status().isOk())
                .andExpect(jsonPath("$[0].description").value("Teams of six"))
                .andExpect(jsonPath("$[1].description").doesNotExist())
                .andExpect(jsonPath("$[1].registrationLink").value("https://example.org/party"))
                .andExpect(jsonPath("$[1].registrationEmail").doesNotExist());
    }

    // ---- the public list -------------------------------------------------------------------------------------------

    @Test
    void anyoneReadsThePublicListWithTheOrganiser() throws Exception {
        // Arrange
        when(listPublicEventsUseCase.execute(any())).thenReturn(List.of(new PublicEvent(event, "Club Voleibol", "club-voley")));

        // Act
        var result = mockMvc.perform(get("/api/v1/public/events?from=2026-11-01&to=2026-11-30&district=porto&association=club-voley")
                .with(fromNewClient()));

        // Assert
        result.andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Autumn tournament"))
                .andExpect(jsonPath("$[0].associationName").value("Club Voleibol"))
                .andExpect(jsonPath("$[0].associationShortName").value("club-voley"))
                .andExpect(jsonPath("$[0].districtName").value("Lisboa"));
        ArgumentCaptor<ListPublicEventsQuery> query = ArgumentCaptor.forClass(ListPublicEventsQuery.class);
        verify(listPublicEventsUseCase).execute(query.capture());
        assertThat(query.getValue()).isEqualTo(new ListPublicEventsQuery(LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30),
                District.PORTO, "club-voley"));
    }

    @Test
    void blankFiltersMeanAny() throws Exception {
        // Arrange
        when(listPublicEventsUseCase.execute(any())).thenReturn(List.of());

        // Act
        var result = mockMvc.perform(get("/api/v1/public/events").param("district", "").param("association", " ").with(fromNewClient()));

        // Assert
        result.andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        verify(listPublicEventsUseCase).execute(new ListPublicEventsQuery(null, null, null, null));
    }

    @Test
    void anUnknownDistrictOrABadDateIsRefusedWithoutReading() throws Exception {
        // Arrange / Act
        var district = mockMvc.perform(get("/api/v1/public/events?district=atlantis").with(fromNewClient()));
        var date = mockMvc.perform(get("/api/v1/public/events?from=yesterday").with(fromNewClient()));

        // Assert
        district.andExpect(status().isUnprocessableContent()).andExpect(jsonPath("$.fields[0]").value("district"));
        date.andExpect(status().isBadRequest());
        verifyNoInteractions(listPublicEventsUseCase);
    }
}
