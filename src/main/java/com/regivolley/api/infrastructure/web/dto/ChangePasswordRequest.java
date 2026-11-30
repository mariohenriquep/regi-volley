package com.regivolley.api.infrastructure.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** The current password as proof and the new one. Credentials: {@link #toString()} shows neither field. */
public record ChangePasswordRequest(
        @NotBlank @Size(max = 1000) String currentPassword,
        @NotBlank @Size(max = 1000) String newPassword) {

    @Override
    public String toString() {
        return "ChangePasswordRequest[redacted]";
    }
}
