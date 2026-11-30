package com.regivolley.api.application.usecase;

import com.regivolley.api.domain.model.valueobject.ScheduledOccurrence;
import com.regivolley.api.domain.model.valueobject.WeeklySlot;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;

/**
 * A one-off session time given as a Lisbon day, start time and duration, turned into instants with the same rules as the weekly
 * schedule (architecture.md section 9: whole minutes, at most four hours, clock changes as {@link WeeklySlot} handles them).
 * Shared by the reschedule and extra-session use cases, which also look for clashes within this margin around the new time.
 */
final class SessionTimes {

    /** The longest a session lasts: sessions starting this much before a new one may still be running. */
    static final Duration LONGEST = Duration.ofMinutes(WeeklySlot.MAX_DURATION_MINUTES);

    private SessionTimes() {
    }

    /** @throws com.regivolley.api.domain.exception.InvalidScheduleException if the time or duration is not acceptable */
    static ScheduledOccurrence on(LocalDate date, LocalTime startTime, int durationMinutes) {
        return new WeeklySlot(date.getDayOfWeek(), startTime, Duration.ofMinutes(durationMinutes)).occurrenceOn(date);
    }
}
