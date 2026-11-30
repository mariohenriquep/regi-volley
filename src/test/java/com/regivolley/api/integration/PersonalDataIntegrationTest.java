package com.regivolley.api.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * RGPD export and erasure (issue #92) over the whole stack, on a seeded world: a member downloads their own data; an
 * administrator erases a deactivated member, whose contact details become placeholders and whose account is gone, while their
 * payments and bookings still count by id.
 */
class PersonalDataIntegrationTest extends AbstractApiIntegrationTest {

    @Test
    void aMemberDownloadsTheirOwnDataWithSubscriptionsPaymentsAndBookings() throws Exception {
        // Arrange
        TenantWorld w = seedWorld();

        // Act
        MvcResult export = expect(200, HttpMethod.GET, "/api/v1/me/data-export", w.member().token(), null);

        // Assert
        assertThat(export.getResponse().getHeader(HttpHeaders.CONTENT_DISPOSITION)).contains("attachment").contains(".json");
        assertThat((String) read(export, "$.profile.memberId")).isEqualTo(w.member().memberId());
        assertThat((String) read(export, "$.profile.email")).isEqualTo(w.member().email());
        assertThat((List<String>) read(export, "$.subscriptions[*].subscriptionId")).containsExactly(w.subscriptionId());
        assertThat((List<String>) read(export, "$.subscriptions[0].payments[*].paymentId")).contains(w.paymentId());
        assertThat((List<String>) read(export, "$.bookings[*].bookingId")).contains(w.bookingId());
        assertThat(body(export)).doesNotContain(w.spare().email()).doesNotContain(w.tenant().admin().email());
    }

    @Test
    void anErasedMemberKeepsTheirIdButLosesTheirContactDetailsAndTheirAccount() throws Exception {
        // Arrange
        TenantWorld w = seedWorld();
        String spare = "/api/v1/members/" + w.spare().memberId();
        expect(422, HttpMethod.POST, spare + "/erasure", w.adminToken(), null);
        expect(200, HttpMethod.POST, spare + "/deactivation", w.adminToken(), null);

        // Act
        MvcResult erased = expect(200, HttpMethod.POST, spare + "/erasure", w.adminToken(), null);
        MvcResult again = expect(200, HttpMethod.POST, spare + "/erasure", w.adminToken(), null);

        // Assert
        assertThat((String) read(erased, "$.member.name")).isEqualTo("Anonymised member");
        assertThat((String) read(erased, "$.member.email")).doesNotContain(w.spare().email());
        assertThat((Boolean) read(erased, "$.credentialsErased")).isTrue();
        assertThat((Boolean) read(again, "$.credentialsErased")).isTrue();
        MvcResult detail = expect(200, HttpMethod.GET, spare, w.adminToken(), null);
        assertThat(body(detail)).doesNotContain(w.spare().email());
        expect(401, HttpMethod.POST, "/api/v1/auth/login", null, json("email", w.spare().email(), "password", PASSWORD));
        expect(401, HttpMethod.GET, "/api/v1/me", w.spare().token(), null);
    }

    @Test
    void aMemberChangesTheirPasswordAndOnlyTheNewOneSignsIn() throws Exception {
        // Arrange
        TenantWorld w = seedWorld();
        String newPassword = "a brand new passphrase";

        // Act
        MvcResult changed = expect(200, HttpMethod.POST, "/api/v1/auth/password-change", w.member().token(),
                json("currentPassword", PASSWORD, "newPassword", newPassword));

        // Assert
        String fresh = read(changed, "$.accessToken");
        expect(200, HttpMethod.GET, "/api/v1/me/profile", fresh, null);
        expect(401, HttpMethod.GET, "/api/v1/me", w.member().token(), null);
        expect(401, HttpMethod.POST, "/api/v1/auth/login", null, json("email", w.member().email(), "password", PASSWORD));
        expect(200, HttpMethod.POST, "/api/v1/auth/login", null, json("email", w.member().email(), "password", newPassword));
    }
}
