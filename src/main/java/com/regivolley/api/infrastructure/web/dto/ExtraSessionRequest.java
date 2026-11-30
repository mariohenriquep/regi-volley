package com.regivolley.api.infrastructure.web.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;

/**
 * An extra session of a group: the day and time in Lisbon local time (the start as {@code HH:mm}), its length in minutes and,
 * optionally, its seats (the group's default when absent).
 */
public record ExtraSessionRequest(
        @NotNull LocalDate date,
        @NotNull LocalTime startTime,
        @NotNull @Min(1) @Max(240) Integer durationMinutes,
        @Min(1) @Max(1000) Integer capacity) {
}
