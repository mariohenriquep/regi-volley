package com.regivolley.api.domain.exception;

import com.regivolley.api.domain.model.valueobject.EventId;

/** An event was changed by a concurrent request between load and save, so this write was rejected and nothing was stored. */
public class EventModifiedConcurrentlyException extends AggregateModifiedConcurrentlyException {

    public EventModifiedConcurrentlyException(EventId eventId) {
        super("event", eventId.value());
    }
}
