package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.SessionId;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Objects;

/**
 * Moves one session to another day and time in Europe/Lisbon, lasting {@code durationMinutes}. The actor must coach the session or
 * be an administrator.
 */
public record RescheduleSessionCommand(Actor actor, SessionId sessionId, LocalDate date, LocalTime startTime, int durationMinutes) {

    public RescheduleSessionCommand {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(sessionId, "sessionId must not be null");
        Objects.requireNonNull(date, "date must not be null");
        Objects.requireNonNull(startTime, "startTime must not be null");
    }
}
