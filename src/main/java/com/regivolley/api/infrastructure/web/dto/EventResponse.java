package com.regivolley.api.infrastructure.web.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * An event as its association's administrators see it. {@code district} is the code and {@code districtName} the name to show;
 * {@code status} is {@code PUBLISHED} or {@code CANCELLED}; exactly one of {@code registrationLink} and {@code registrationEmail}
 * is present, and {@code description} only when there is one.
 */
public record EventResponse(UUID id, String title, Instant startsAt, Instant endsAt, String location, String district,
                            String districtName, String description, String registrationLink, String registrationEmail,
                            String status) {
}
