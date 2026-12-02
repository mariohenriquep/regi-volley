package com.regivolley.api.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Issue #124 over the whole stack: a member opens a session and sees the coach, who is coming (short names only) and the note; only
 * the session's staff may write or remove the note, whatever the client sends.
 */
class SessionDetailsIntegrationTest extends AbstractApiIntegrationTest {

    @Test
    void theCoachWritesTheNoteAndTheBookedMemberSeesItWithTheCoachAndTheAttendees() throws Exception {
        // Arrange
        TenantWorld w = seedWorld();
        String details = "/api/v1/sessions/" + w.sessionId();

        // Act
        MvcResult written = expect(200, HttpMethod.PUT, details + "/note", w.adminToken(), json("text", "  Bring the white shirt  "));
        MvcResult seen = expect(200, HttpMethod.GET, details, w.member().token(), null);

        // Assert
        assertThat((String) read(written, "$.text")).isEqualTo("Bring the white shirt");
        assertThat((String) read(seen, "$.note.text")).isEqualTo("Bring the white shirt");
        assertThat((String) read(seen, "$.myBookingStatus")).isEqualTo("CONFIRMED");
        assertThat((String) read(seen, "$.myBookingId")).isEqualTo(w.bookingId());
        assertThat((List<String>) read(seen, "$.attendees[*].name")).containsExactly("Rita C.");
        assertThat((List<Boolean>) read(seen, "$.attendees[*].you")).containsExactly(true);
        assertThat((Boolean) read(seen, "$.canEditNote")).isFalse();
        assertThat(body(seen)).doesNotContain("Rita Costa").doesNotContain("@").doesNotContain("memberId");
    }

    @Test
    void aMemberCannotWriteOrRemoveTheNote() throws Exception {
        // Arrange
        TenantWorld w = seedWorld();
        String note = "/api/v1/sessions/" + w.sessionId() + "/note";
        expect(200, HttpMethod.PUT, note, w.adminToken(), json("text", "Original"));

        // Act
        MvcResult write = send(HttpMethod.PUT, note, w.member().token(), json("text", "Hijacked"));
        MvcResult remove = send(HttpMethod.DELETE, note, w.member().token(), null);
        MvcResult after = expect(200, HttpMethod.GET, "/api/v1/sessions/" + w.sessionId(), w.member().token(), null);

        // Assert
        assertThat(write.getResponse().getStatus()).isEqualTo(403);
        assertThat(remove.getResponse().getStatus()).isEqualTo(403);
        assertThat((String) read(after, "$.note.text")).isEqualTo("Original");
    }

    @Test
    void theCoachRemovesTheNote() throws Exception {
        // Arrange
        TenantWorld w = seedWorld();
        String note = "/api/v1/sessions/" + w.sessionId() + "/note";
        expect(200, HttpMethod.PUT, note, w.adminToken(), json("text", "Gone soon"));

        // Act
        expect(204, HttpMethod.DELETE, note, w.adminToken(), null);
        MvcResult after = expect(200, HttpMethod.GET, "/api/v1/sessions/" + w.sessionId(), w.adminToken(), null);

        // Assert
        assertThat(body(after)).doesNotContain("Gone soon");
        assertThat((Boolean) read(after, "$.canEditNote")).isTrue();
    }

    @Test
    void aBlankNoteIsRefusedOnItsField() throws Exception {
        // Arrange
        TenantWorld w = seedWorld();

        // Act
        MvcResult refused = send(HttpMethod.PUT, "/api/v1/sessions/" + w.sessionId() + "/note", w.adminToken(), json("text", "   "));

        // Assert
        assertThat(refused.getResponse().getStatus()).isEqualTo(422);
        assertThat((List<String>) read(refused, "$.fields")).containsExactly("note");
    }
}
