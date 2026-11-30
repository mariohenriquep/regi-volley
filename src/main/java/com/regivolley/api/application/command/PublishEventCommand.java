package com.regivolley.api.application.command;

import java.util.Objects;

/** An administrator publishes an event of their association (US-25). */
public record PublishEventCommand(Actor actor, EventDetails details) {

    public PublishEventCommand {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(details, "details must not be null");
    }
}
