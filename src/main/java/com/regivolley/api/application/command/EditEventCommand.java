package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.EventId;

import java.util.Objects;

/** An administrator replaces what an event of their association says (US-25). */
public record EditEventCommand(Actor actor, EventId eventId, EventDetails details) {

    public EditEventCommand {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(eventId, "eventId must not be null");
        Objects.requireNonNull(details, "details must not be null");
    }
}
