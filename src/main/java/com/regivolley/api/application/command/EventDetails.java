package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.District;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Objects;

/**
 * What an administrator types for an event (US-25): the title, the Lisbon day and the start and end times (an end at or before
 * the start is on the next day, for an evening that runs past midnight), where it is, the district, an optional description,
 * and how to sign up (a link or an email address, exactly one of them).
 */
public record EventDetails(String title, LocalDate date, LocalTime startTime, LocalTime endTime, String location,
                           District district, String description, String registrationLink, String registrationEmail) {

    public EventDetails {
        Objects.requireNonNull(date, "date must not be null");
        Objects.requireNonNull(startTime, "startTime must not be null");
        Objects.requireNonNull(endTime, "endTime must not be null");
    }
}
