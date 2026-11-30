package com.regivolley.api.domain.factory;

import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.District;
import com.regivolley.api.domain.model.valueobject.EventId;
import com.regivolley.api.domain.model.valueobject.EventRegistration;
import com.regivolley.api.domain.model.valueobject.EventStatus;

import java.time.Clock;
import java.time.Instant;

/**
 * Creates and reconstitutes {@link Event}s: the only place an event is born. {@link Event}'s constructor checks every invariant.
 * Stateless, so its methods are static.
 */
public final class EventFactory {

    private EventFactory() {
    }

    /** A newly published event (US-25), with a generated id, at version 0. It must start in the future. */
    public static Event publish(AssociationId associationId, String title, Instant startsAt, Instant endsAt, String location,
                                District district, String description, EventRegistration registration, Clock clock) {
        if (!startsAt.isAfter(clock.instant())) {
            throw new InvalidFieldException("date", "The event must start in the future");
        }
        return new Event(EventId.generate(), associationId, title, startsAt, endsAt, location, district, description,
                registration, EventStatus.PUBLISHED, 0L);
    }

    /** Rebuilds an event from persisted data. */
    public static Event reconstitute(EventId id, AssociationId associationId, String title, Instant startsAt, Instant endsAt,
                                     String location, District district, String description, EventRegistration registration,
                                     EventStatus status, long version) {
        return new Event(id, associationId, title, startsAt, endsAt, location, district, description, registration, status,
                version);
    }
}
