package com.regivolley.api.application.result;

import java.time.Instant;
import java.util.Objects;

/** The staff's note on a session (issue #124): its text, who wrote it last (their display name) and when. */
public record SessionNoteDetails(String text, String authorName, Instant updatedAt) {

    public SessionNoteDetails {
        Objects.requireNonNull(text, "text must not be null");
        Objects.requireNonNull(authorName, "authorName must not be null");
        Objects.requireNonNull(updatedAt, "updatedAt must not be null");
    }
}
