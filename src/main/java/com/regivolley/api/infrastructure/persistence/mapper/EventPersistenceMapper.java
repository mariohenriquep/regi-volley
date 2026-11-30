package com.regivolley.api.infrastructure.persistence.mapper;

import com.regivolley.api.domain.factory.EventFactory;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.District;
import com.regivolley.api.domain.model.valueobject.EmailAddress;
import com.regivolley.api.domain.model.valueobject.EventId;
import com.regivolley.api.domain.model.valueobject.EventRegistration;
import com.regivolley.api.domain.model.valueobject.EventStatus;
import com.regivolley.api.infrastructure.persistence.entity.EventJpaEntity;

/** Translates an {@link Event} to and from {@link EventJpaEntity}. */
public final class EventPersistenceMapper {

    private EventPersistenceMapper() {
    }

    /** Rebuilds the aggregate through its factory, which re-checks its invariants. */
    public static Event toDomain(EventJpaEntity entity) {
        EventRegistration registration = new EventRegistration(entity.getRegistrationLink(),
                entity.getRegistrationEmail() == null ? null : new EmailAddress(entity.getRegistrationEmail()));
        return EventFactory.reconstitute(new EventId(entity.getId()), new AssociationId(entity.getAssociationId()),
                entity.getTitle(), entity.getStartsAt(), entity.getEndsAt(), entity.getLocation(),
                District.valueOf(entity.getDistrict()), entity.getDescription(), registration,
                EventStatus.valueOf(entity.getStatus()), entity.getVersion() == null ? 0L : entity.getVersion());
    }

    /** Copies the event onto {@code entity} (new, or loaded and managed). The version stays with the persistence layer. */
    public static void apply(Event event, EventJpaEntity entity) {
        entity.setId(event.id().value());
        entity.setAssociationId(event.associationId().value());
        entity.setTitle(event.title());
        entity.setStartsAt(event.startsAt());
        entity.setEndsAt(event.endsAt());
        entity.setLocation(event.location());
        entity.setDistrict(event.district().name());
        entity.setDescription(event.description().orElse(null));
        entity.setRegistrationLink(event.registration().linkValue().orElse(null));
        entity.setRegistrationEmail(event.registration().emailValue().map(EmailAddress::value).orElse(null));
        entity.setStatus(event.status().name());
    }
}
