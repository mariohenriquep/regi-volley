package com.regivolley.api.domain.exception;

/** An invariant of a session note does not hold (e.g. reconstructed with a negative version): a programming or data error, never shown to users. */
public class InvalidSessionNoteException extends RuntimeException {

    public InvalidSessionNoteException(String message) {
        super(message);
    }
}
