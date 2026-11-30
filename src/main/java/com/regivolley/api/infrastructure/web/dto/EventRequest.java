package com.regivolley.api.infrastructure.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

/**
 * An event, to publish one or to replace what an existing one says (US-25): the Lisbon day with start and end times (an end at
 * or before the start is on the next day), the place, the district (one of the {@code District} names, e.g. {@code LISBOA}), an
 * optional description, and how to sign up: {@code registrationLink} or {@code registrationEmail}, exactly one.
 */
public record EventRequest(
        @NotBlank @Size(max = 120) String title,
        @NotNull @PlausibleDate LocalDate date,
        @NotNull LocalTime startTime,
        @NotNull LocalTime endTime,
        @NotBlank @Size(max = 200) String location,
        @NotBlank @Size(max = 30) String district,
        @Size(max = 2000) String description,
        @Size(max = 500) String registrationLink,
        @Size(max = 254) String registrationEmail) {
}
