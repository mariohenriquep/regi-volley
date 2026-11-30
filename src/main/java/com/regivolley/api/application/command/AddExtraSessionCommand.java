package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.TrainingGroupId;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Objects;

/**
 * Adds one session to a group outside its weekly schedule, on a day and time in Europe/Lisbon, lasting {@code durationMinutes},
 * with {@code capacity} seats (the group's default when null). The actor must coach the group or be an administrator.
 */
public record AddExtraSessionCommand(Actor actor, TrainingGroupId trainingGroupId, LocalDate date, LocalTime startTime, int durationMinutes,
                                     Integer capacity) {

    public AddExtraSessionCommand {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(trainingGroupId, "trainingGroupId must not be null");
        Objects.requireNonNull(date, "date must not be null");
        Objects.requireNonNull(startTime, "startTime must not be null");
    }
}
