package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.ListPublicEventsQuery;
import com.regivolley.api.application.result.PublicEvent;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.exception.ShortNameNotFoundException;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.ShortName;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.EventRepository;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * US-26. A visitor, signed in or not, looks for events of every association by district and Lisbon day. Only what an event
 * publishes is read, so this is the one listing that spans associations (architecture.md section 8). An event that is over is
 * never listed; a cancelled one is, marked. The window starts today and runs 90 days unless the visitor picks the days, at most a
 * year; the answer holds at most {@value #LIMIT} events, soonest first. An unknown short name is a 404, as on the public page.
 */
@Service
public class ListPublicEventsService implements ListPublicEventsUseCase {

    static final int LIMIT = 200;
    static final int DEFAULT_DAYS = 90;
    static final int MAX_DAYS = 366;

    private final EventRepository events;
    private final AssociationRepository associations;
    private final Clock clock;

    public ListPublicEventsService(EventRepository events, AssociationRepository associations, Clock clock) {
        this.events = events;
        this.associations = associations;
        this.clock = clock;
    }

    @Override
    public List<PublicEvent> execute(ListPublicEventsQuery query) {
        LocalDate today = EventTimes.today(clock);
        LocalDate from = query.from() == null ? today : query.from();
        LocalDate to = query.to() == null ? from.plusDays(DEFAULT_DAYS) : query.to();
        if (to.isBefore(from)) {
            throw new InvalidFieldException("to", "The last day must not be before the first");
        }
        if (from.plusDays(MAX_DAYS).isBefore(to)) {
            throw new InvalidFieldException("to", "Look at most a year ahead at a time");
        }
        Optional<Association> organiser = Optional.ofNullable(query.shortName()).map(this::association);

        Instant now = clock.instant();
        Instant fromStart = EventTimes.startOf(from);
        Instant endsAfter = fromStart.isAfter(now) ? fromStart : now;
        Instant startsBefore = EventTimes.startOf(to.plusDays(1));
        List<Event> found = events.findListedBetween(endsAfter, startsBefore, Optional.ofNullable(query.district()),
                organiser.map(Association::id), LIMIT);

        Map<AssociationId, Optional<Association>> byId = new HashMap<>();
        organiser.ifPresent(association -> byId.put(association.id(), Optional.of(association)));
        return found.stream()
                .map(event -> byId.computeIfAbsent(event.associationId(), associations::findById)
                        .map(association -> new PublicEvent(event, association.name(), association.shortName().value()))
                        .orElse(null))
                .filter(Objects::nonNull)
                .toList();
    }

    private Association association(String raw) {
        ShortName shortName = ShortName.tryOf(raw).orElseThrow(() -> new ShortNameNotFoundException(raw));
        return associations.findByShortName(shortName).orElseThrow(() -> new ShortNameNotFoundException(shortName));
    }
}
