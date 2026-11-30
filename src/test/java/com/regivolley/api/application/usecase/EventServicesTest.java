package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.CancelEventCommand;
import com.regivolley.api.application.command.EditEventCommand;
import com.regivolley.api.application.command.EventDetails;
import com.regivolley.api.application.command.ListEventsQuery;
import com.regivolley.api.application.command.PublishEventCommand;
import com.regivolley.api.domain.exception.EventModifiedConcurrentlyException;
import com.regivolley.api.domain.exception.EventNotFoundException;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.exception.NotAllowedException;
import com.regivolley.api.domain.factory.EventFactory;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.District;
import com.regivolley.api.domain.model.valueobject.EmailAddress;
import com.regivolley.api.domain.model.valueobject.EventId;
import com.regivolley.api.domain.model.valueobject.EventRegistration;
import com.regivolley.api.domain.model.valueobject.EventStatus;
import com.regivolley.api.domain.repository.EventRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.AdditionalAnswers.returnsFirstArg;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** US-25: publish, edit, cancel and list an association's events; administrators only, the tenant from the actor. */
@ExtendWith(MockitoExtension.class)
class EventServicesTest {

    @Mock
    private MemberRepository members;
    @Mock
    private EventRepository events;

    private final DirectTransactions transactions = new DirectTransactions();

    private Association association;
    private Member admin;
    private Member coach;
    private Event event;
    private PublishEventUseCase publish;
    private EditEventUseCase edit;
    private CancelEventUseCase cancel;
    private ListEventsUseCase list;

    /** Saturday 14 Nov 2026 in Lisbon (winter time, UTC+0). */
    private static EventDetails details(LocalTime start, LocalTime end) {
        return new EventDetails("Autumn tournament", LocalDate.of(2026, 11, 14), start, end, "Pavilhão Central", District.LISBOA,
                "Teams of six", "https://example.org/autumn", null);
    }

    @BeforeEach
    void setUp() {
        association = Data.association();
        admin = Data.admin(association);
        coach = Data.coach(association);
        event = EventFactory.publish(association.id(), "Autumn tournament", Instant.parse("2026-11-14T10:00:00Z"),
                Instant.parse("2026-11-14T18:00:00Z"), "Pavilhão Central", District.LISBOA, null,
                EventRegistration.of("https://example.org/autumn", null), Data.CLOCK);
        publish = new PublishEventService(members, events, transactions, Data.CLOCK);
        edit = new EditEventService(members, events, transactions, Data.CLOCK);
        cancel = new CancelEventService(members, events, transactions, Data.CLOCK);
        list = new ListEventsService(members, events);
        lenient().when(members.findById(association.id(), admin.id())).thenReturn(Optional.of(admin));
        lenient().when(members.findById(association.id(), coach.id())).thenReturn(Optional.of(coach));
        lenient().when(events.save(any(Event.class))).thenAnswer(returnsFirstArg());
        lenient().when(events.findById(association.id(), event.id())).thenReturn(Optional.of(event));
    }

    @Test
    void anAdministratorPublishesAnEventInLisbonTime() {
        // Arrange
        PublishEventCommand command = new PublishEventCommand(Data.actor(admin), details(LocalTime.of(10, 0), LocalTime.of(18, 0)));

        // Act
        Event published = publish.execute(command);

        // Assert
        assertThat(published.associationId()).isEqualTo(association.id());
        assertThat(published.startsAt()).isEqualTo(Instant.parse("2026-11-14T10:00:00Z"));
        assertThat(published.endsAt()).isEqualTo(Instant.parse("2026-11-14T18:00:00Z"));
        assertThat(published.status()).isEqualTo(EventStatus.PUBLISHED);
        assertThat(published.description()).contains("Teams of six");
        verify(events).save(published);
        assertThat(transactions.opened()).isEqualTo(1);
    }

    @Test
    void anEndAtOrBeforeTheStartIsOnTheNextDay() {
        // Arrange
        PublishEventCommand command = new PublishEventCommand(Data.actor(admin), details(LocalTime.of(21, 0), LocalTime.of(2, 0)));

        // Act
        Event published = publish.execute(command);

        // Assert
        assertThat(published.endsAt()).isEqualTo(Instant.parse("2026-11-15T02:00:00Z"));
    }

    @Test
    void summerTimeIsTakenIntoAccount() {
        // Arrange
        EventDetails summer = new EventDetails("Beach day", LocalDate.of(2027, 7, 3), LocalTime.of(10, 0), LocalTime.of(12, 0),
                "Praia", District.FARO, null, null, "beach@example.org");

        // Act
        Event published = publish.execute(new PublishEventCommand(Data.actor(admin), summer));

        // Assert
        assertThat(published.startsAt()).isEqualTo(Instant.parse("2027-07-03T09:00:00Z"));
        assertThat(published.registration().emailValue()).contains(new EmailAddress("beach@example.org"));
    }

    @Test
    void aCoachMayNotPublish() {
        // Arrange
        PublishEventCommand command = new PublishEventCommand(Data.actor(coach), details(LocalTime.of(10, 0), LocalTime.of(18, 0)));

        // Act / Assert
        assertThrows(NotAllowedException.class, () -> publish.execute(command));
        verify(events, never()).save(any());
    }

    @Test
    void aMissingRegistrationIsRefusedBeforeAnythingIsRead() {
        // Arrange
        EventDetails none = new EventDetails("T", LocalDate.of(2026, 11, 14), LocalTime.of(10, 0), LocalTime.of(11, 0), "Hall",
                District.PORTO, null, " ", null);

        // Act
        InvalidFieldException thrown = assertThrows(InvalidFieldException.class,
                () -> publish.execute(new PublishEventCommand(Data.actor(admin), none)));

        // Assert
        assertThat(thrown.field()).isEqualTo("registration");
        assertThat(transactions.opened()).isZero();
    }

    @Test
    void anAdministratorEditsAnEventOfTheirAssociation() {
        // Arrange
        EventDetails changed = new EventDetails("Winter tournament", LocalDate.of(2026, 11, 21), LocalTime.of(9, 0),
                LocalTime.of(17, 0), "Escola Norte", District.PORTO, null, null, "events@example.org");

        // Act
        Event edited = edit.execute(new EditEventCommand(Data.actor(admin), event.id(), changed));

        // Assert
        assertThat(edited.id()).isEqualTo(event.id());
        assertThat(edited.title()).isEqualTo("Winter tournament");
        assertThat(edited.startsAt()).isEqualTo(Instant.parse("2026-11-21T09:00:00Z"));
        assertThat(edited.district()).isEqualTo(District.PORTO);
        verify(events).save(edited);
    }

    @Test
    void anEventOfAnotherAssociationIsNotFound() {
        // Arrange
        EventId foreign = EventId.generate();
        when(events.findById(association.id(), foreign)).thenReturn(Optional.empty());

        // Act / Assert
        assertThrows(EventNotFoundException.class, () -> edit.execute(new EditEventCommand(Data.actor(admin), foreign,
                details(LocalTime.of(10, 0), LocalTime.of(18, 0)))));
        assertThrows(EventNotFoundException.class, () -> cancel.execute(new CancelEventCommand(Data.actor(admin), foreign)));
    }

    @Test
    void aCoachMayNotEditOrCancel() {
        // Arrange
        EditEventCommand editing = new EditEventCommand(Data.actor(coach), event.id(), details(LocalTime.of(10, 0), LocalTime.of(18, 0)));
        CancelEventCommand cancelling = new CancelEventCommand(Data.actor(coach), event.id());

        // Act / Assert
        assertThrows(NotAllowedException.class, () -> edit.execute(editing));
        assertThrows(NotAllowedException.class, () -> cancel.execute(cancelling));
        verify(events, never()).save(any());
    }

    @Test
    void anAdministratorCancelsAnEventOnce() {
        // Arrange
        Event cancelled = event.cancel(Data.CLOCK);

        // Act
        Event result = cancel.execute(new CancelEventCommand(Data.actor(admin), event.id()));
        when(events.findById(association.id(), event.id())).thenReturn(Optional.of(cancelled));
        Event again = cancel.execute(new CancelEventCommand(Data.actor(admin), event.id()));

        // Assert
        assertThat(result.isCancelled()).isTrue();
        assertThat(again).isSameAs(cancelled);
        verify(events).save(result);
    }

    @Test
    void aConflictIsRetriedInANewTransaction() {
        // Arrange
        when(events.save(any(Event.class))).thenThrow(new EventModifiedConcurrentlyException(event.id()))
                .thenAnswer(returnsFirstArg());

        // Act
        Event result = cancel.execute(new CancelEventCommand(Data.actor(admin), event.id()));

        // Assert
        assertThat(result.isCancelled()).isTrue();
        assertThat(transactions.opened()).isEqualTo(2);
    }

    @Test
    void anAdministratorListsTheEventsOfTheirAssociation() {
        // Arrange
        when(events.findAllByAssociation(association.id())).thenReturn(List.of(event));

        // Act
        List<Event> found = list.execute(new ListEventsQuery(Data.actor(admin)));

        // Assert
        assertThat(found).containsExactly(event);
    }

    @Test
    void aCoachMayNotList() {
        // Arrange
        ListEventsQuery query = new ListEventsQuery(Data.actor(coach));

        // Act / Assert
        assertThrows(NotAllowedException.class, () -> list.execute(query));
    }
}
