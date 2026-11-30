package com.regivolley.api.infrastructure.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * The token from the emailed activation link, the first password and the version of the privacy policy the person accepted. The
 * version is needed only by a member an administrator added (they have not consented yet); otherwise it is ignored. A credential:
 * never printed.
 */
public record ActivateAccountRequest(
        @NotBlank @Size(max = 200) String token,
        @NotBlank @Size(max = 1000) String password,
        @Size(max = 50) String policyVersion) {

    @Override
    public String toString() {
        return "ActivateAccountRequest[redacted]";
    }
}
