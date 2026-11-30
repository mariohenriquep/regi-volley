package com.regivolley.api.infrastructure.persistence.adapter;

import com.regivolley.api.domain.exception.EventModifiedConcurrentlyException;
import com.regivolley.api.domain.factory.EventFactory;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.District;
import com.regivolley.api.domain.model.valueobject.EventRegistration;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.EventRepository;
import com.regivolley.api.infrastructure.AbstractPostgresIntegrationTest;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

/** Events (US-25, US-26): round trip, optimistic lock, tenant isolation and the public listing across associations. */
@PersistenceTest
class EventRepositoryAdapterTest extends AbstractPostgresIntegrationTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-10-12T09:00:00Z"), ZoneOffset.UTC);
    /** Far ahead, so events other test classes leave behind do not fall in the window. */
    private static final Instant DAY = Instant.parse("2030-05-04T09:00:00Z");

    @Autowired
    private EventRepository events;
    @Autowired
    private AssociationRepository associations;
    @Autowired
    private EntityManager entityManager;
    @Autowired
    private JdbcTemplate jdbc;

    private Association newAssociation() {
        return associations.save(Fixtures.association());
    }

    private void flushAndClear() {
        entityManager.flush();
        entityManager.clear();
    }

    private static Event event(AssociationId association, String title, Instant start, District district, EventRegistration registration) {
        return EventFactory.publish(association, title, start, start.plusSeconds(4 * 3600), "Pavilhão", district, "About it",
                registration, CLOCK);
    }

    private static Event event(AssociationId association, String title, Instant start, District district) {
        return event(association, title, start, district, EventRegistration.of("https://example.org/" + title, null));
    }

    @Test
    void aNewEventComesBackWithAllItsFields() {
        // Arrange
        Association association = newAssociation();
        Event event = event(association.id(), "Tournament", DAY, District.BRAGANCA, EventRegistration.of(null, "events@example.org"));

        // Act
        events.save(event);
        flushAndClear();
        Event loaded = events.findById(association.id(), event.id()).orElseThrow();

        // Assert
        assertThat(loaded).usingRecursiveComparison().isEqualTo(event);
    }

    @Test
    void savingAgainUpdatesInPlaceAndMovesTheVersionByOne() {
        // Arrange
        Association association = newAssociation();
        Event stored = events.save(event(association.id(), "Tournament", DAY, District.PORTO));
        flushAndClear();

        // Act
        Event cancelled = events.save(events.findById(association.id(), stored.id()).orElseThrow().cancel(CLOCK));
        flushAndClear();

        // Assert
        Event loaded = events.findById(association.id(), stored.id()).orElseThrow();
        assertThat(loaded.isCancelled()).isTrue();
        assertThat(loaded.version()).isEqualTo(1L);
        assertThat(cancelled.version()).isEqualTo(1L);
    }

    @Test
    void aStaleCopyIsAConflict() {
        // Arrange
        Association association = newAssociation();
        Event stored = events.save(event(association.id(), "Tournament", DAY, District.PORTO));
        flushAndClear();
        Event first = events.findById(association.id(), stored.id()).orElseThrow();
        events.save(first.cancel(CLOCK));
        flushAndClear();

        // Act / Assert
        assertThrows(EventModifiedConcurrentlyException.class, () -> events.save(first.cancel(CLOCK)));
    }

    @Test
    void anotherAssociationNeitherReadsNorOverwritesTheEvent() {
        // Arrange
        Association owner = newAssociation();
        Association intruder = newAssociation();
        Event stored = events.save(event(owner.id(), "Tournament", DAY, District.PORTO));
        flushAndClear();
        Event forged = EventFactory.reconstitute(stored.id(), intruder.id(), "Hijacked", stored.startsAt(), stored.endsAt(),
                "Elsewhere", District.FARO, null, stored.registration(), stored.status(), 0L);

        // Act
        Optional<Event> seen = events.findById(intruder.id(), stored.id());
        List<Event> listed = events.findAllByAssociation(intruder.id());

        // Assert
        assertThat(seen).isEmpty();
        assertThat(listed).isEmpty();
        assertThrows(RuntimeException.class, () -> {
            events.save(forged);
            entityManager.flush();
        });
    }

    @Test
    void anAssociationsEventsComeSoonestFirst() {
        // Arrange
        Association association = newAssociation();
        Event later = events.save(event(association.id(), "Later", DAY.plusSeconds(86400), District.PORTO));
        Event sooner = events.save(event(association.id(), "Sooner", DAY, District.PORTO));
        flushAndClear();

        // Act
        List<Event> found = events.findAllByAssociation(association.id());

        // Assert
        assertThat(found).extracting(Event::id).containsExactly(sooner.id(), later.id());
    }

    @Test
    void thePublicListingSpansAssociationsWithinTheWindowAndFilters() {
        // Arrange
        Association one = newAssociation();
        Association two = newAssociation();
        Event porto = events.save(event(one.id(), "Porto", DAY, District.PORTO));
        Event viseu = events.save(event(two.id(), "Viseu", DAY.plusSeconds(3600), District.VISEU));
        Event cancelled = events.save(event(two.id(), "Cancelled", DAY.plusSeconds(7200), District.VISEU).cancel(CLOCK));
        Event tooLate = events.save(event(one.id(), "TooLate", DAY.plusSeconds(10 * 86400), District.PORTO));
        Event over = events.save(event(one.id(), "Over", DAY.minusSeconds(5 * 3600), District.PORTO));
        flushAndClear();
        Set<AssociationId> mine = Set.of(one.id(), two.id());
        Instant windowStart = DAY.minusSeconds(3600);
        Instant windowEnd = DAY.plusSeconds(86400);

        // Act
        List<Event> all = events.findListedBetween(windowStart, windowEnd, Optional.empty(), Optional.empty(), 500).stream()
                .filter(found -> mine.contains(found.associationId())).toList();
        List<Event> inViseu = events.findListedBetween(windowStart, windowEnd, Optional.of(District.VISEU), Optional.empty(), 500)
                .stream().filter(found -> mine.contains(found.associationId())).toList();
        List<Event> ofOne = events.findListedBetween(windowStart, windowEnd, Optional.empty(), Optional.of(one.id()), 500);
        List<Event> limited = events.findListedBetween(windowStart, windowEnd, Optional.empty(), Optional.of(two.id()), 1);

        // Assert
        assertThat(all).extracting(Event::id).containsExactly(porto.id(), viseu.id(), cancelled.id());
        assertThat(all).extracting(Event::id).doesNotContain(tooLate.id(), over.id());
        assertThat(inViseu).extracting(Event::id).containsExactly(viseu.id(), cancelled.id());
        assertThat(ofOne).extracting(Event::id).containsExactly(porto.id());
        assertThat(limited).extracting(Event::id).containsExactly(viseu.id());
    }

    private static final String INSERT = "insert into events (id, association_id, title, starts_at, ends_at, location, district,"
            + " registration_link, registration_email, status, version) values (gen_random_uuid(), ?, 'T', now(),"
            + " now() + interval '1 hour', 'L', 'PORTO', ?, ?, 'PUBLISHED', 0)";

    @Test
    void theDatabaseRefusesARowWithBothRegistrations() {
        // Arrange
        Association association = newAssociation();

        // Act / Assert
        assertThrows(DataIntegrityViolationException.class,
                () -> jdbc.update(INSERT, association.id().value(), "https://example.org", "a@b.co"));
    }

    @Test
    void theDatabaseRefusesARowWithNoRegistration() {
        // Arrange
        Association association = newAssociation();

        // Act / Assert
        assertThrows(DataIntegrityViolationException.class, () -> jdbc.update(INSERT, association.id().value(), null, null));
    }
}
