package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.SessionId;

import java.util.Objects;

/** The session's coach or an administrator writes (or rewrites) the session's note (issue #124). The text is checked by the note. */
public record WriteSessionNoteCommand(Actor actor, SessionId sessionId, String text) {

    public WriteSessionNoteCommand {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(sessionId, "sessionId must not be null");
    }
}
