package com.regivolley.api.application.result;

import java.util.Objects;

/**
 * Someone holding a seat in a session, as another member sees them (issue #124): a short name ("Ana S.") and whether it is the
 * caller. Deliberately nothing else - no id, no contact, no attendance mark.
 */
public record SessionAttendee(String name, boolean you) {

    public SessionAttendee {
        Objects.requireNonNull(name, "name must not be null");
    }
}
