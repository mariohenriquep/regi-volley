package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.District;

import java.time.LocalDate;

/**
 * A visitor looks for events (US-26): between two Lisbon days (both optional: from today, for 90 days), in one district or
 * anywhere, of one association (its short name) or of all of them.
 */
public record ListPublicEventsQuery(LocalDate from, LocalDate to, District district, String shortName) {
}
