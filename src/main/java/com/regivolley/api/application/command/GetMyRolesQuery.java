package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.Language;

import java.util.Objects;

/**
 * The caller asks which roles they hold now in their association. {@code language} is the one the app shows: the app asks on every
 * opening and after every language change, so it is remembered here for the caller's emails (issue #117).
 */
public record GetMyRolesQuery(Actor actor, Language language) {

    public GetMyRolesQuery {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(language, "language must not be null");
    }
}
