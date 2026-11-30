package com.regivolley.api.domain.exception;

/** An event that was cancelled, or has already ended, cannot be changed any more. */
public class EventClosedException extends BusinessRuleException {

    public EventClosedException(String message) {
        super(message);
    }
}
