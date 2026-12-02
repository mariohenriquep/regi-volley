package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.SessionId;

import java.util.Objects;

/** The session's coach or an administrator removes the session's note (issue #124). */
public record RemoveSessionNoteCommand(Actor actor, SessionId sessionId) {

    public RemoveSessionNoteCommand {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(sessionId, "sessionId must not be null");
    }
}
