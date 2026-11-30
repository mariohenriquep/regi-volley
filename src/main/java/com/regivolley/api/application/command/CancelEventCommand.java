package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.EventId;

import java.util.Objects;

/** An administrator cancels an event of their association; it stays listed, marked as cancelled. */
public record CancelEventCommand(Actor actor, EventId eventId) {

    public CancelEventCommand {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(eventId, "eventId must not be null");
    }
}
