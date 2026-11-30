package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.EventDetails;
import com.regivolley.api.domain.model.valueobject.ScheduleZone;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;

/**
 * The instants of an event typed as a Lisbon day with start and end times (architecture.md section 9). An end at or before the
 * start is on the next day. A wall-clock time that a clock change skips is moved forward by the gap, and one that happens twice
 * is the earlier, as {@link ZonedDateTime#of} does.
 */
final class EventTimes {

    private static final ZoneId LISBON = ScheduleZone.LISBON.zoneId();

    private EventTimes() {
    }

    static Instant start(EventDetails details) {
        return ZonedDateTime.of(details.date(), details.startTime(), LISBON).toInstant();
    }

    static Instant end(EventDetails details) {
        LocalDate endDay = details.endTime().isAfter(details.startTime()) ? details.date() : details.date().plusDays(1);
        return ZonedDateTime.of(endDay, details.endTime(), LISBON).toInstant();
    }

    /** The first instant of a Lisbon day. */
    static Instant startOf(LocalDate day) {
        return day.atStartOfDay(LISBON).toInstant();
    }

    static LocalDate today(Clock clock) {
        return LocalDate.now(clock.withZone(LISBON));
    }
}
