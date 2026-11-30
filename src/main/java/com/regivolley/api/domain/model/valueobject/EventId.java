package com.regivolley.api.domain.model.valueobject;

import com.regivolley.api.domain.shared.ValueObject;

import java.util.Objects;
import java.util.UUID;

/** Typed identifier of a public event (Evento, US-25). */
public record EventId(UUID value) implements ValueObject {

    public EventId {
        Objects.requireNonNull(value, "EventId value must not be null");
    }

    public static EventId generate() {
        return new EventId(UUID.randomUUID());
    }

    public static EventId of(UUID value) {
        return new EventId(value);
    }

    @Override
    public String toString() {
        return value.toString();
    }
}
