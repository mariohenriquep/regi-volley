package com.regivolley.api.application.result;

import com.regivolley.api.domain.model.entity.Event;

import java.util.Objects;

/** An event as the public list shows it, with the association that organises it (its name and the short name of its page). */
public record PublicEvent(Event event, String associationName, String associationShortName) {

    public PublicEvent {
        Objects.requireNonNull(event, "event must not be null");
        Objects.requireNonNull(associationName, "associationName must not be null");
        Objects.requireNonNull(associationShortName, "associationShortName must not be null");
    }
}
