package com.regivolley.api.application.command;

import java.util.Objects;

/** A member's own contact details. */
public record MyProfileQuery(Actor actor) {

    public MyProfileQuery {
        Objects.requireNonNull(actor, "actor must not be null");
    }
}
