package com.regivolley.api.domain.exception;

import com.regivolley.api.domain.model.valueobject.EventId;

/** Thrown when an event id doesn't exist in the association it is addressed to (maps to "not found"). */
public class EventNotFoundException extends RuntimeException {

    private final EventId eventId;

    public EventNotFoundException(EventId eventId) {
        super("Event not found in this association: " + eventId);
        this.eventId = eventId;
    }

    public EventId eventId() {
        return eventId;
    }
}
