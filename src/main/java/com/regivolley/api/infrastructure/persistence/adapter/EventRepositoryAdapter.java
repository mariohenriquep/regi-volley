package com.regivolley.api.infrastructure.persistence.adapter;

import com.regivolley.api.domain.exception.EventModifiedConcurrentlyException;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.District;
import com.regivolley.api.domain.model.valueobject.EventId;
import com.regivolley.api.domain.repository.EventRepository;
import com.regivolley.api.infrastructure.persistence.entity.EventJpaEntity;
import com.regivolley.api.infrastructure.persistence.mapper.EventPersistenceMapper;
import jakarta.persistence.EntityManager;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** {@link EventRepository} on Spring Data JPA; every save of an existing event moves its version forward by one. */
@Component
public class EventRepositoryAdapter implements EventRepository {

    private final EventJpaRepository events;
    private final EntityManager entityManager;

    public EventRepositoryAdapter(EventJpaRepository events, EntityManager entityManager) {
        this.events = events;
        this.entityManager = entityManager;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Event> findById(AssociationId associationId, EventId id) {
        return events.findByIdAndAssociationId(id.value(), associationId.value()).map(EventPersistenceMapper::toDomain);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Event> findAllByAssociation(AssociationId associationId) {
        return events.findAllByAssociationIdOrderByStartsAtAscIdAsc(associationId.value()).stream()
                .map(EventPersistenceMapper::toDomain)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Event> findListedBetween(Instant endsAfter, Instant startsBefore, Optional<District> district,
                                         Optional<AssociationId> association, int limit) {
        return events.findListed(endsAfter, startsBefore, district.map(District::name).orElse(null),
                        association.map(AssociationId::value).orElse(null), PageRequest.of(0, limit)).stream()
                .map(EventPersistenceMapper::toDomain)
                .toList();
    }

    @Override
    @Transactional
    public Event save(Event event) {
        return WriteSupport.translatingConflicts(() -> EventPersistenceMapper.toDomain(
                WriteSupport.write(events, entityManager,
                        events.findForUpdateByIdAndAssociationId(event.id().value(), event.associationId().value()),
                        event.version(), EventJpaEntity::new,
                        entity -> EventPersistenceMapper.apply(event, entity),
                        EventJpaEntity::getVersion, () -> conflict(event))),
                () -> conflict(event));
    }

    private static EventModifiedConcurrentlyException conflict(Event event) {
        return new EventModifiedConcurrentlyException(event.id());
    }
}
