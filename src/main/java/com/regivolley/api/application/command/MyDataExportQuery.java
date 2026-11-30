package com.regivolley.api.application.command;

import java.util.Objects;

/** A member asks for a copy of everything the association holds about them (RGPD access and portability). */
public record MyDataExportQuery(Actor actor) {

    public MyDataExportQuery {
        Objects.requireNonNull(actor, "actor must not be null");
    }
}
