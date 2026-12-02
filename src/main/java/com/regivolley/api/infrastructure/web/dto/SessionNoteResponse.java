package com.regivolley.api.infrastructure.web.dto;

import java.time.Instant;

/** The staff's note on a session (issue #124): the text, who wrote it last and when. */
public record SessionNoteResponse(String text, String authorName, Instant updatedAt) {
}
