package com.regivolley.api.infrastructure.web.dto;

import jakarta.validation.constraints.Size;

/**
 * The note the staff write on the session in the path (issue #124). The domain trims it and requires it (422 on {@code note} when
 * blank or longer than 1000 characters); the size bound here only stops an oversized body early.
 */
public record SessionNoteRequest(@Size(max = 4000) String text) {
}
