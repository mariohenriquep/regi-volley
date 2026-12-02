package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.Language;
import com.regivolley.api.domain.model.valueobject.LevelId;

import java.util.Objects;

/**
 * An administrator adds a person to the association directly (#41), without a join request: their contact details, the level to
 * start at ({@code null} for the entry level), whether they also coach, and the administrator's language, the new member's until
 * they open the app themselves (issue #117). Personal data: {@link #toString()} prints the actor only.
 */
public record AddMemberCommand(Actor actor, String name, String email, String phone, LevelId levelId, boolean coach, Language language) {

    public AddMemberCommand {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(language, "language must not be null");
    }

    @Override
    public String toString() {
        return "AddMemberCommand[actor=" + actor + ", details redacted]";
    }
}
