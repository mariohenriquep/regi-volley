package com.regivolley.api.application.command;

import java.util.Objects;

/** An administrator reads every event of their association, past ones included. */
public record ListEventsQuery(Actor actor) {

    public ListEventsQuery {
        Objects.requireNonNull(actor, "actor must not be null");
    }
}
