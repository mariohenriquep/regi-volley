package com.regivolley.api.infrastructure.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** The caller's corrected name and phone. Personal data: {@link #toString()} prints neither. */
public record ProfileRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 30) String phone) {

    @Override
    public String toString() {
        return "ProfileRequest[redacted]";
    }
}
