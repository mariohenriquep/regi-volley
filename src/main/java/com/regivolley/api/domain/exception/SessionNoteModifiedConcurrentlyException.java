package com.regivolley.api.domain.exception;

import com.regivolley.api.domain.model.valueobject.SessionId;

/** A session's note was changed by a concurrent request between load and save, so this write was rejected and nothing was stored. */
public class SessionNoteModifiedConcurrentlyException extends AggregateModifiedConcurrentlyException {

    public SessionNoteModifiedConcurrentlyException(SessionId sessionId) {
        super("session note", sessionId.value());
    }
}
