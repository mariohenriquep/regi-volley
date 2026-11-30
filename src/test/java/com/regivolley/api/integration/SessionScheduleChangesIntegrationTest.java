package com.regivolley.api.integration;

import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;

/**
 * One-off schedule changes over the whole stack: the coach moves a session (the booking stays, the member is told, generation does
 * not bring the old time back) and adds an extra session that members book like any other.
 */
class SessionScheduleChangesIntegrationTest extends AbstractApiIntegrationTest {

    @Test
    void theCoachMovesASessionTheBookingStaysAndGenerationDoesNotBringTheOldTimeBack() throws Exception {
        // Arrange
        TenantWorld w = seedWorld();
        Instant before = Instant.parse(read(expect(200, HttpMethod.GET, "/api/v1/sessions?weekOf=2026-10-14", w.member().token(), null),
                "$[0].startsAt"));
        Mockito.clearInvocations(notifier);

        // Act
        MvcResult moved = expect(200, HttpMethod.PUT, "/api/v1/sessions/" + w.sessionId() + "/schedule", w.adminToken(),
                "{\"date\":\"2026-10-15\",\"startTime\":\"19:00\",\"durationMinutes\":60}");
        generateSessionsFor(w.tenant());
        MvcResult week = expect(200, HttpMethod.GET, "/api/v1/coaching/sessions?weekOf=2026-10-14", w.adminToken(), null);
        MvcResult clash = send(HttpMethod.PUT, "/api/v1/sessions/" + w.sessionId() + "/schedule", w.adminToken(),
                "{\"date\":\"2026-10-21\",\"startTime\":\"20:00\",\"durationMinutes\":90}");

        // Assert
        assertThat((String) read(moved, "$.startsAt")).isEqualTo("2026-10-15T18:00:00Z");
        assertThat((String) read(moved, "$.endsAt")).isEqualTo("2026-10-15T19:00:00Z");
        assertThat((List<String>) read(moved, "$.bookings[*].memberId")).containsExactly(w.member().memberId());
        assertThat((List<String>) read(week, "$[*].sessionId")).containsExactly(w.sessionId());
        assertThat((List<Boolean>) read(week, "$[*].rescheduled")).containsExactly(true);
        assertThat(clash.getResponse().getStatus()).as(body(clash)).isEqualTo(422);
        Mockito.verify(notifier).sessionRescheduled(any(), any(), any(), eq(before));
    }

    @Test
    void anExtraSessionOpensForBookingLikeAnyOther() throws Exception {
        // Arrange
        TenantWorld w = seedWorld();

        // Act
        MvcResult added = expect(201, HttpMethod.POST, "/api/v1/training-groups/" + w.groupId() + "/sessions", w.adminToken(),
                "{\"date\":\"2026-10-17\",\"startTime\":\"10:00\",\"durationMinutes\":120,\"capacity\":6}");
        String extraId = read(added, "$.id");
        MvcResult booked = expect(201, HttpMethod.POST, "/api/v1/sessions/" + extraId + "/bookings", w.member().token(), null);
        generateSessionsFor(w.tenant());
        MvcResult week = expect(200, HttpMethod.GET, "/api/v1/coaching/sessions?weekOf=2026-10-14", w.adminToken(), null);
        MvcResult past = send(HttpMethod.POST, "/api/v1/training-groups/" + w.groupId() + "/sessions", w.adminToken(),
                "{\"date\":\"2026-10-01\",\"startTime\":\"10:00\",\"durationMinutes\":60}");
        MvcResult byAMember = send(HttpMethod.POST, "/api/v1/training-groups/" + w.groupId() + "/sessions", w.member().token(),
                "{\"date\":\"2026-10-18\",\"startTime\":\"10:00\",\"durationMinutes\":60}");

        // Assert
        assertThat((String) read(added, "$.startsAt")).isEqualTo("2026-10-17T09:00:00Z");
        assertThat((Integer) read(added, "$.capacity")).isEqualTo(6);
        assertThat((String) read(booked, "$.status")).isEqualTo("CONFIRMED");
        assertThat((List<String>) read(week, "$[*].sessionId")).containsExactlyInAnyOrder(w.sessionId(), extraId);
        assertThat((List<Boolean>) read(week, "$[?(@.sessionId == '" + extraId + "')].extra")).containsExactly(true);
        assertThat(past.getResponse().getStatus()).isEqualTo(422);
        assertThat(byAMember.getResponse().getStatus()).isEqualTo(403);
    }
}
