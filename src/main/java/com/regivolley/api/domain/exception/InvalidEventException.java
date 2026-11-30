package com.regivolley.api.domain.exception;

/** An invariant of an event does not hold (e.g. reconstructed with a negative version): a programming or data error, never shown to users. */
public class InvalidEventException extends RuntimeException {

    public InvalidEventException(String message) {
        super(message);
    }
}
