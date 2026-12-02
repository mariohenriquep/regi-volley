package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.SessionId;

import java.util.Objects;

/** A member opens one session to see who is coming, who coaches it and the staff's note (issue #124). */
public record GetSessionDetailsQuery(Actor actor, SessionId sessionId) {

    public GetSessionDetailsQuery {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(sessionId, "sessionId must not be null");
    }
}
