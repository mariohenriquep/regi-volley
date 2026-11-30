package com.regivolley.api.domain.model.entity;

import com.regivolley.api.domain.exception.EventClosedException;
import com.regivolley.api.domain.exception.InvalidEventException;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.District;
import com.regivolley.api.domain.model.valueobject.EventId;
import com.regivolley.api.domain.model.valueobject.EventRegistration;
import com.regivolley.api.domain.model.valueobject.EventStatus;
import com.regivolley.api.domain.shared.AggregateRoot;
import com.regivolley.api.domain.shared.FieldRules;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import java.util.Optional;

/**
 * A public event of an association (Evento, US-25): an internal tournament or a social gathering, with a title, when and where it
 * happens (the district is what visitors search by, US-26), a description and how to sign up, which is external (a link or an
 * email address). It is listed publicly from the moment it is published until it ends; a cancelled event stays listed, marked
 * as cancelled, so nobody turns up. Once cancelled, or once over, it cannot be changed. Immutable: every change returns a new
 * instance. Created and reconstituted only by {@code EventFactory}.
 */
public final class Event implements AggregateRoot {

    public static final int MAX_TITLE_LENGTH = 120;
    public static final int MAX_LOCATION_LENGTH = 200;
    public static final int MAX_DESCRIPTION_LENGTH = 2000;
    /** An event is one day's gathering at most. */
    public static final Duration LONGEST = Duration.ofHours(24);

    private final EventId id;
    private final AssociationId associationId;
    private final String title;
    private final Instant startsAt;
    private final Instant endsAt;
    private final String location;
    private final District district;
    private final String description;
    private final EventRegistration registration;
    private final EventStatus status;
    private final long version;

    /**
     * Checks every invariant, so no event exists in an invalid state. Public because the only callers are {@code EventFactory}
     * and this class; the architecture test pins that.
     *
     * @param description optional; blank is kept as none
     * @param version     the optimistic-lock version it was loaded with (0 for a new event)
     */
    public Event(EventId id, AssociationId associationId, String title, Instant startsAt, Instant endsAt, String location,
                 District district, String description, EventRegistration registration, EventStatus status, long version) {
        Objects.requireNonNull(id, "id must not be null");
        Objects.requireNonNull(associationId, "associationId must not be null");
        Objects.requireNonNull(startsAt, "startsAt must not be null");
        Objects.requireNonNull(endsAt, "endsAt must not be null");
        Objects.requireNonNull(registration, "registration must not be null");
        Objects.requireNonNull(status, "status must not be null");
        if (version < 0) {
            throw new InvalidEventException("The version must not be negative");
        }
        if (district == null) {
            throw new InvalidFieldException("district", "Choose the district");
        }
        if (!endsAt.isAfter(startsAt)) {
            throw new InvalidFieldException("endTime", "The event must end after it starts");
        }
        if (Duration.between(startsAt, endsAt).compareTo(LONGEST) > 0) {
            throw new InvalidFieldException("endTime", "An event lasts at most 24 hours");
        }
        this.id = id;
        this.associationId = associationId;
        this.title = FieldRules.requiredText("title", title, MAX_TITLE_LENGTH);
        this.startsAt = startsAt;
        this.endsAt = endsAt;
        this.location = FieldRules.requiredText("location", location, MAX_LOCATION_LENGTH);
        this.district = district;
        this.description = optionalText(description);
        this.registration = registration;
        this.status = status;
        this.version = version;
    }

    private static String optionalText(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.strip();
        FieldRules.requireMaxLength("description", trimmed, MAX_DESCRIPTION_LENGTH);
        return trimmed;
    }

    /**
     * Replaces what the event says. Refused once it is cancelled or over; a new time must still be in the future, as when it was
     * published.
     */
    public Event edit(String newTitle, Instant newStartsAt, Instant newEndsAt, String newLocation, District newDistrict,
                      String newDescription, EventRegistration newRegistration, Clock clock) {
        requireOpen(clock);
        boolean moved = !newStartsAt.equals(startsAt) || !newEndsAt.equals(endsAt);
        if (moved) {
            requireStartInFuture(newStartsAt, clock);
        }
        return new Event(id, associationId, newTitle, newStartsAt, newEndsAt, newLocation, newDistrict, newDescription,
                newRegistration, status, version);
    }

    /** Cancels the event; cancelling it again changes nothing. An event that is over cannot be cancelled. */
    public Event cancel(Clock clock) {
        if (status == EventStatus.CANCELLED) {
            return this;
        }
        if (hasEnded(clock)) {
            throw new EventClosedException("An event that is over cannot be cancelled");
        }
        return new Event(id, associationId, title, startsAt, endsAt, location, district, description, registration,
                EventStatus.CANCELLED, version);
    }

    /** Refuses a start that is not in the future: an event is published, or moved, ahead of time. */
    private static void requireStartInFuture(Instant startsAt, Clock clock) {
        if (!startsAt.isAfter(clock.instant())) {
            throw new InvalidFieldException("date", "The event must start in the future");
        }
    }

    private void requireOpen(Clock clock) {
        if (status == EventStatus.CANCELLED) {
            throw new EventClosedException("A cancelled event cannot be changed");
        }
        if (hasEnded(clock)) {
            throw new EventClosedException("An event that is over cannot be changed");
        }
    }

    public boolean hasEnded(Clock clock) {
        return !endsAt.isAfter(clock.instant());
    }

    public boolean isCancelled() {
        return status == EventStatus.CANCELLED;
    }

    public EventId id() {
        return id;
    }

    public AssociationId associationId() {
        return associationId;
    }

    public String title() {
        return title;
    }

    public Instant startsAt() {
        return startsAt;
    }

    public Instant endsAt() {
        return endsAt;
    }

    public String location() {
        return location;
    }

    public District district() {
        return district;
    }

    public Optional<String> description() {
        return Optional.ofNullable(description);
    }

    public EventRegistration registration() {
        return registration;
    }

    public EventStatus status() {
        return status;
    }

    /** Optimistic-lock version: concurrent edits must not be lost. */
    public long version() {
        return version;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Event other)) return false;
        return id.equals(other.id);
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }

    @Override
    public String toString() {
        return "Event{id=%s, associationId=%s, status=%s}".formatted(id, associationId, status);
    }
}
