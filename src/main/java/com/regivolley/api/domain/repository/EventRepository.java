package com.regivolley.api.domain.repository;

import com.regivolley.api.domain.exception.EventModifiedConcurrentlyException;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.District;
import com.regivolley.api.domain.model.valueobject.EventId;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * Port for {@link Event} aggregates. Every read is scoped to one association (architecture.md section 8) except
 * {@link #findListedBetween}, the public listing of US-26, which spans associations by design and returns only what an event
 * publishes anyway.
 */
public interface EventRepository {

    Optional<Event> findById(AssociationId associationId, EventId id);

    /** All events of the association, soonest first. */
    List<Event> findAllByAssociation(AssociationId associationId);

    /**
     * The events of every association (or of {@code association} only) that have not ended at {@code endsAfter} and start
     * before {@code startsBefore}, in {@code district} when given, soonest first, at most {@code limit} of them. Cancelled events
     * are included: the public list marks them.
     */
    List<Event> findListedBetween(Instant endsAfter, Instant startsBefore, Optional<District> district,
                                  Optional<AssociationId> association, int limit);

    /**
     * Inserts a new event or updates an existing one, and returns it as stored, with its new version.
     *
     * @throws EventModifiedConcurrentlyException if the stored event is no longer at the version of {@code event}; nothing is
     *         written. Retry in a new transaction.
     */
    Event save(Event event);
}
