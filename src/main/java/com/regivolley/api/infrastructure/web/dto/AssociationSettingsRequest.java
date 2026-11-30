package com.regivolley.api.infrastructure.web.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * The association's details and rules, replacing what it says now (US-01, RN-01, RN-03, RN-10, RN-11). No short name (the public
 * address never changes), no id and no tenant: the association is the caller's. The limits match the domain's
 * ({@code Association.MAX_*}, {@code SessionGenerationPolicy.MAX_WINDOW_WEEKS}), which decides again.
 */
public record AssociationSettingsRequest(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 20) String nif,
        @NotBlank @Size(max = 100) String locality,
        @NotBlank @Size(max = 254) String contactEmail,
        @NotNull @Min(1) @Max(60) Integer bookingWindowDays,
        @NotNull @Min(0) @Max(168) Integer freeCancellationHours,
        @NotNull @Min(1) @Max(31) Integer noShowLimit,
        @NotNull @Min(1) @Max(12) Integer sessionGenerationWeeks) {
}
