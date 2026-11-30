package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.ListPublicEventsQuery;
import com.regivolley.api.application.result.PublicEvent;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.exception.ShortNameNotFoundException;
import com.regivolley.api.domain.factory.EventFactory;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.valueobject.District;
import com.regivolley.api.domain.model.valueobject.EventRegistration;
import com.regivolley.api.domain.model.valueobject.ShortName;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.EventRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** US-26: the public list of events, across associations, by district and Lisbon day. "Now" is 12 Oct 2026, 10:00 in Lisbon. */
@ExtendWith(MockitoExtension.class)
class ListPublicEventsServiceTest {

    @Mock
    private EventRepository events;
    @Mock
    private AssociationRepository associations;

    private ListPublicEventsUseCase list;
    private Association club;
    private Association other;

    @BeforeEach
    void setUp() {
        list = new ListPublicEventsService(events, associations, Data.CLOCK);
        club = Data.association();
        other = Data.association();
    }

    private Event eventOf(Association association, String title) {
        return EventFactory.publish(association.id(), title, Instant.parse("2026-11-14T10:00:00Z"),
                Instant.parse("2026-11-14T18:00:00Z"), "Hall", District.LISBOA, null,
                EventRegistration.of("https://example.org", null), Data.CLOCK);
    }

    @Test
    void byDefaultItListsFromNowForNinetyDaysWithTheOrganiser() {
        // Arrange
        Event first = eventOf(club, "A");
        Event second = eventOf(other, "B");
        Event third = eventOf(club, "C");
        when(events.findListedBetween(Data.NOW, Instant.parse("2027-01-11T00:00:00Z"), Optional.empty(), Optional.empty(),
                ListPublicEventsService.LIMIT)).thenReturn(List.of(first, second, third));
        when(associations.findById(club.id())).thenReturn(Optional.of(club));
        when(associations.findById(other.id())).thenReturn(Optional.of(other));

        // Act
        List<PublicEvent> found = list.execute(new ListPublicEventsQuery(null, null, null, null));

        // Assert
        assertThat(found).extracting(entry -> entry.event().title()).containsExactly("A", "B", "C");
        assertThat(found.get(1).associationName()).isEqualTo(other.name());
        assertThat(found.get(0).associationShortName()).isEqualTo(club.shortName().value());
        verify(associations, times(1)).findById(club.id());
    }

    @Test
    void aFutureWindowStartsAtTheFirstLisbonDayAndRunsThroughTheLast() {
        // Arrange
        LocalDate from = LocalDate.of(2027, 7, 1);
        LocalDate to = LocalDate.of(2027, 7, 31);
        when(events.findListedBetween(Instant.parse("2027-06-30T23:00:00Z"), Instant.parse("2027-07-31T23:00:00Z"),
                Optional.of(District.FARO), Optional.empty(), ListPublicEventsService.LIMIT)).thenReturn(List.of());

        // Act
        List<PublicEvent> found = list.execute(new ListPublicEventsQuery(from, to, District.FARO, null));

        // Assert
        assertThat(found).isEmpty();
    }

    @Test
    void oneAssociationIsChosenByItsShortName() {
        // Arrange
        Event event = eventOf(club, "A");
        when(associations.findByShortName(club.shortName())).thenReturn(Optional.of(club));
        when(events.findListedBetween(any(), any(), any(), any(), anyInt())).thenReturn(List.of(event));

        // Act
        List<PublicEvent> found = list.execute(new ListPublicEventsQuery(null, null, null, club.shortName().value()));

        // Assert
        assertThat(found).hasSize(1);
        verify(events).findListedBetween(any(), any(), any(), any(), anyInt());
        verify(associations, never()).findById(any());
    }

    @Test
    void anUnknownShortNameIsNotFound() {
        // Arrange
        when(associations.findByShortName(ShortName.of("nobody-here"))).thenReturn(Optional.empty());
        ListPublicEventsQuery unknown = new ListPublicEventsQuery(null, null, null, "nobody-here");
        ListPublicEventsQuery malformed = new ListPublicEventsQuery(null, null, null, "NOT A NAME!");

        // Act / Assert
        assertThrows(ShortNameNotFoundException.class, () -> list.execute(unknown));
        assertThrows(ShortNameNotFoundException.class, () -> list.execute(malformed));
        verify(events, never()).findListedBetween(any(), any(), any(), any(), anyInt());
    }

    @Test
    void anEventWhoseAssociationIsGoneIsLeftOut() {
        // Arrange
        Event event = eventOf(club, "A");
        when(events.findListedBetween(any(), any(), any(), any(), anyInt())).thenReturn(List.of(event));
        when(associations.findById(club.id())).thenReturn(Optional.empty());

        // Act
        List<PublicEvent> found = list.execute(new ListPublicEventsQuery(null, null, null, null));

        // Assert
        assertThat(found).isEmpty();
    }

    @Test
    void theLastDayMustNotBeBeforeTheFirstAndTheWindowIsAtMostAYear() {
        // Arrange
        LocalDate from = LocalDate.of(2026, 11, 1);
        ListPublicEventsQuery backwards = new ListPublicEventsQuery(from, from.minusDays(1), null, null);
        ListPublicEventsQuery tooLong = new ListPublicEventsQuery(from, from.plusDays(ListPublicEventsService.MAX_DAYS + 1), null, null);
        ListPublicEventsQuery longest = new ListPublicEventsQuery(from, from.plusDays(ListPublicEventsService.MAX_DAYS), null, null);
        when(events.findListedBetween(any(), any(), any(), any(), anyInt())).thenReturn(List.of());

        // Act
        InvalidFieldException before = assertThrows(InvalidFieldException.class, () -> list.execute(backwards));
        InvalidFieldException year = assertThrows(InvalidFieldException.class, () -> list.execute(tooLong));
        List<PublicEvent> fine = list.execute(longest);

        // Assert
        assertThat(before.field()).isEqualTo("to");
        assertThat(year.field()).isEqualTo("to");
        assertThat(fine).isEmpty();
    }
}
