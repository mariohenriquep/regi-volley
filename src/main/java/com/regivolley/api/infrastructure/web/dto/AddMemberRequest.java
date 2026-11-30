package com.regivolley.api.infrastructure.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/**
 * A person the administrator adds directly: contact details, the level to start at (absent for the entry level) and whether they
 * also coach (absent for no). Personal data: {@link #toString()} prints none of it.
 */
public record AddMemberRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 254) String email,
        @NotBlank @Size(max = 30) String phone,
        UUID levelId,
        Boolean coach) {

    @Override
    public String toString() {
        return "AddMemberRequest[redacted]";
    }
}
