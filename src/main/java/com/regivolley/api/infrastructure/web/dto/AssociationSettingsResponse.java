package com.regivolley.api.infrastructure.web.dto;

import java.util.UUID;

/**
 * The caller's association as its administrators edit it: details (the short name read-only, it is the public address) and the
 * timing rules: bookings open {@code bookingWindowDays} before a session (RN-03), cancelling is free until
 * {@code freeCancellationHours} before it (RN-10), {@code noShowLimit} no-shows in a month warn (RN-11), and sessions are generated
 * {@code sessionGenerationWeeks} ahead (RN-01). {@code nif} is absent when the association has none.
 */
public record AssociationSettingsResponse(UUID id, String name, String shortName, String nif, String locality, String contactEmail,
                                          int bookingWindowDays, int freeCancellationHours, int noShowLimit,
                                          int sessionGenerationWeeks) {
}
