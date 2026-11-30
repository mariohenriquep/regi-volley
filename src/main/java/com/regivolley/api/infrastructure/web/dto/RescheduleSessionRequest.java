package com.regivolley.api.infrastructure.web.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;

/** The new day and time of one session in Lisbon local time, the start as {@code HH:mm}, and its length in minutes. */
public record RescheduleSessionRequest(
        @NotNull LocalDate date,
        @NotNull LocalTime startTime,
        @NotNull @Min(1) @Max(240) Integer durationMinutes) {
}
