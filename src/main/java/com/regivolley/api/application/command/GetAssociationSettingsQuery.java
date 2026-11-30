package com.regivolley.api.application.command;

import java.util.Objects;

/** An administrator reads their association's details and rules (US-01, RN-01, RN-03, RN-10, RN-11). */
public record GetAssociationSettingsQuery(Actor actor) {

    public GetAssociationSettingsQuery {
        Objects.requireNonNull(actor, "actor must not be null");
    }
}
