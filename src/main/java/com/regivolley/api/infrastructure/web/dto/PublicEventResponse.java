package com.regivolley.api.infrastructure.web.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * An event in the public list (US-26): what the association published, and which association it is, by name and the short name
 * of its public page. A {@code CANCELLED} event is still listed until it would have ended, so nobody turns up.
 */
public record PublicEventResponse(UUID id, String title, Instant startsAt, Instant endsAt, String location, String district,
                                  String districtName, String description, String registrationLink, String registrationEmail,
                                  String status, String associationName, String associationShortName) {
}
