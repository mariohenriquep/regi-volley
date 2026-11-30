package com.regivolley.api.domain.model.entity;

import com.regivolley.api.domain.exception.EventClosedException;
import com.regivolley.api.domain.exception.InvalidEventException;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.factory.EventFactory;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.District;
import com.regivolley.api.domain.model.valueobject.EventId;
import com.regivolley.api.domain.model.valueobject.EventRegistration;
import com.regivolley.api.domain.model.valueobject.EventStatus;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

/** US-25: an event's invariants, its edits and its cancellation. */
class EventTest {

    private static final Instant NOW = Instant.parse("2026-10-12T09:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final Instant START = Instant.parse("2026-11-14T10:00:00Z");
    private static final Instant END = Instant.parse("2026-11-14T18:00:00Z");
    private static final AssociationId ASSOCIATION = new AssociationId(UUID.randomUUID());
    private static final EventRegistration LINK = EventRegistration.of("https://example.org/t", null);

    private static Event published() {
        return EventFactory.publish(ASSOCIATION, " Autumn tournament ", START, END, "Pavilhão Central", District.LISBOA,
                "  Teams of six.  ", LINK, CLOCK);
    }

    private static Event with(String title, Instant start, Instant end, String location, District district, String description,
                              long version) {
        return new Event(EventId.generate(), ASSOCIATION, title, start, end, location, district, description, LINK,
                EventStatus.PUBLISHED, version);
    }

    @Nested
    class Invariants {

        @Test
        void aPublishedEventKeepsWhatWasTypedTrimmed() {
            // Arrange / Act
            Event event = published();

            // Assert
            assertThat(event.title()).isEqualTo("Autumn tournament");
            assertThat(event.description()).contains("Teams of six.");
            assertThat(event.status()).isEqualTo(EventStatus.PUBLISHED);
            assertThat(event.version()).isZero();
            assertThat(event.associationId()).isEqualTo(ASSOCIATION);
            assertThat(event.district()).isEqualTo(District.LISBOA);
            assertThat(event.registration()).isEqualTo(LINK);
            assertThat(event.toString()).doesNotContain("Autumn");
        }

        @Test
        void aBlankDescriptionIsNone() {
            // Arrange / Act
            Event event = with("T", START, END, "Hall", District.PORTO, "   ", 0);

            // Assert
            assertThat(event.description()).isEmpty();
        }

        @Test
        void theTitleAndLocationAreRequiredAndBounded() {
            // Arrange / Act
            InvalidFieldException noTitle = assertThrows(InvalidFieldException.class,
                    () -> with(" ", START, END, "Hall", District.PORTO, null, 0));
            InvalidFieldException longTitle = assertThrows(InvalidFieldException.class,
                    () -> with("x".repeat(Event.MAX_TITLE_LENGTH + 1), START, END, "Hall", District.PORTO, null, 0));
            InvalidFieldException noLocation = assertThrows(InvalidFieldException.class,
                    () -> with("T", START, END, "", District.PORTO, null, 0));
            InvalidFieldException longDescription = assertThrows(InvalidFieldException.class,
                    () -> with("T", START, END, "Hall", District.PORTO, "d".repeat(Event.MAX_DESCRIPTION_LENGTH + 1), 0));

            // Assert
            assertThat(noTitle.field()).isEqualTo("title");
            assertThat(longTitle.field()).isEqualTo("title");
            assertThat(noLocation.field()).isEqualTo("location");
            assertThat(longDescription.field()).isEqualTo("description");
        }

        @Test
        void theDistrictIsRequired() {
            // Arrange / Act
            InvalidFieldException thrown = assertThrows(InvalidFieldException.class,
                    () -> with("T", START, END, "Hall", null, null, 0));

            // Assert
            assertThat(thrown.field()).isEqualTo("district");
        }

        @Test
        void itEndsAfterItStartsAndLastsAtMostADay() {
            // Arrange / Act
            InvalidFieldException same = assertThrows(InvalidFieldException.class,
                    () -> with("T", START, START, "Hall", District.PORTO, null, 0));
            InvalidFieldException tooLong = assertThrows(InvalidFieldException.class,
                    () -> with("T", START, START.plus(Event.LONGEST).plusSeconds(60), "Hall", District.PORTO, null, 0));
            Event fullDay = with("T", START, START.plus(Event.LONGEST), "Hall", District.PORTO, null, 0);

            // Assert
            assertThat(same.field()).isEqualTo("endTime");
            assertThat(tooLong.getMessage()).isEqualTo("An event lasts at most 24 hours");
            assertThat(Duration.between(fullDay.startsAt(), fullDay.endsAt())).isEqualTo(Event.LONGEST);
        }

        @Test
        void aNegativeVersionIsADataError() {
            // Arrange / Act / Assert
            assertThrows(InvalidEventException.class, () -> with("T", START, END, "Hall", District.PORTO, null, -1));
        }

        @Test
        void eventsAreEqualByIdOnly() {
            // Arrange
            Event event = published();

            // Act
            Event renamed = event.edit("Other", START, END, "Hall", District.FARO, null, LINK, CLOCK);

            // Assert
            assertThat(renamed).isEqualTo(event).hasSameHashCodeAs(event);
            assertThat(renamed).isNotEqualTo(published());
        }
    }

    @Nested
    class Publishing {

        @Test
        void anEventMustStartInTheFuture() {
            // Arrange / Act
            InvalidFieldException thrown = assertThrows(InvalidFieldException.class, () -> EventFactory.publish(ASSOCIATION, "T",
                    NOW, NOW.plusSeconds(3600), "Hall", District.PORTO, null, LINK, CLOCK));

            // Assert
            assertThat(thrown.field()).isEqualTo("date");
            assertThat(thrown.getMessage()).isEqualTo("The event must start in the future");
        }
    }

    @Nested
    class Editing {

        @Test
        void replacesWhatTheEventSaysAndKeepsItsVersionAndStatus() {
            // Arrange
            Event event = published();
            EventRegistration email = EventRegistration.of(null, "events@example.org");

            // Act
            Event edited = event.edit("Winter tournament", START.plusSeconds(3600), END.plusSeconds(3600), "Escola Norte",
                    District.PORTO, null, email, CLOCK);

            // Assert
            assertThat(edited.title()).isEqualTo("Winter tournament");
            assertThat(edited.startsAt()).isEqualTo(START.plusSeconds(3600));
            assertThat(edited.district()).isEqualTo(District.PORTO);
            assertThat(edited.description()).isEmpty();
            assertThat(edited.registration()).isEqualTo(email);
            assertThat(edited.version()).isEqualTo(event.version());
            assertThat(edited.status()).isEqualTo(EventStatus.PUBLISHED);
        }

        @Test
        void aTimeMovedIntoThePastIsRefused() {
            // Arrange
            Event event = published();

            // Act
            InvalidFieldException thrown = assertThrows(InvalidFieldException.class,
                    () -> event.edit("T", NOW.minusSeconds(60), NOW.plusSeconds(3600), "Hall", District.PORTO, null, LINK, CLOCK));

            // Assert
            assertThat(thrown.field()).isEqualTo("date");
        }

        @Test
        void anEventUnderWayCanStillBeCorrectedWithoutMovingIt() {
            // Arrange
            Event event = published();
            Clock during = Clock.fixed(START.plusSeconds(60), ZoneOffset.UTC);

            // Act
            Event edited = event.edit("Typo fixed", START, END, "Hall", District.LISBOA, null, LINK, during);

            // Assert
            assertThat(edited.title()).isEqualTo("Typo fixed");
        }

        @Test
        void anEventThatIsOverCannotBeChanged() {
            // Arrange
            Event event = published();
            Clock after = Clock.fixed(END, ZoneOffset.UTC);

            // Act
            EventClosedException thrown = assertThrows(EventClosedException.class,
                    () -> event.edit("T", START, END, "Hall", District.LISBOA, null, LINK, after));

            // Assert
            assertThat(thrown.getMessage()).isEqualTo("An event that is over cannot be changed");
            assertThat(event.hasEnded(after)).isTrue();
        }

        @Test
        void aCancelledEventCannotBeChanged() {
            // Arrange
            Event cancelled = published().cancel(CLOCK);

            // Act
            EventClosedException thrown = assertThrows(EventClosedException.class,
                    () -> cancelled.edit("T", START, END, "Hall", District.LISBOA, null, LINK, CLOCK));

            // Assert
            assertThat(thrown.getMessage()).isEqualTo("A cancelled event cannot be changed");
        }
    }

    @Nested
    class Cancelling {

        @Test
        void marksTheEventCancelledAndCancellingAgainChangesNothing() {
            // Arrange
            Event event = published();

            // Act
            Event cancelled = event.cancel(CLOCK);

            // Assert
            assertThat(cancelled.isCancelled()).isTrue();
            assertThat(cancelled.status()).isEqualTo(EventStatus.CANCELLED);
            assertThat(cancelled.cancel(CLOCK)).isSameAs(cancelled);
            assertThat(event.isCancelled()).isFalse();
        }

        @Test
        void anEventThatIsOverCannotBeCancelled() {
            // Arrange
            Event event = published();

            // Act
            EventClosedException thrown = assertThrows(EventClosedException.class,
                    () -> event.cancel(Clock.fixed(END.plusSeconds(1), ZoneOffset.UTC)));

            // Assert
            assertThat(thrown.getMessage()).isEqualTo("An event that is over cannot be cancelled");
        }
    }

    @Test
    void theFactoryRebuildsAStoredEvent() {
        // Arrange
        EventId id = EventId.generate();

        // Act
        Event event = EventFactory.reconstitute(id, ASSOCIATION, "T", START, END, "Hall", District.ACORES, "d", LINK,
                EventStatus.CANCELLED, 4);

        // Assert
        assertThat(event.id()).isEqualTo(id);
        assertThat(event.status()).isEqualTo(EventStatus.CANCELLED);
        assertThat(event.version()).isEqualTo(4);
        assertThat(event.endsAt()).isEqualTo(END);
        assertThat(event.location()).isEqualTo("Hall");
        assertThat(District.ACORES.displayName()).isEqualTo("Açores");
        assertThat(EventId.of(id.value())).isEqualTo(id).hasToString(id.value().toString());
    }
}
