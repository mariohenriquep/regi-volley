package com.regivolley.api.integration;

import com.regivolley.api.application.identity.AccountLink;
import com.regivolley.api.application.identity.AccountLinkPurpose;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * #41 and #66 over the whole stack: an administrator adds a coach directly, the person accepts the privacy policy when they activate,
 * and an administrator deactivates and reactivates a member.
 */
class AddAndReactivateMemberIntegrationTest extends AbstractApiIntegrationTest {

    @Test
    void anAddedCoachActivatesOnlyOnceTheyAcceptThePolicyAndThenSignsIn() throws Exception {
        // Arrange
        Tenant tenant = registerTenant();
        String admin = tenant.admin().token();
        String second = read(expect(200, HttpMethod.GET, "/api/v1/levels", admin, null), "$.levels[1].id");
        String email = "joana." + unique() + "@example.com";

        // Act
        MvcResult added = expect(201, HttpMethod.POST, "/api/v1/members", admin, "{\"name\":\"Joana Reis\",\"email\":\"" + email
                + "\",\"phone\":\"912345670\",\"levelId\":\"" + second + "\",\"coach\":true}");
        String memberId = read(added, "$.id");
        AccountLink link = sentLinkTo(email, AccountLinkPurpose.ACTIVATION);
        MvcResult withoutConsent = expect(422, HttpMethod.POST, "/api/v1/auth/activate", null, json("token", link.token(), "password", PASSWORD));
        Map<String, Object> before = jdbc.queryForMap("select consent_given_at, consent_policy_version from members where id = ?", UUID.fromString(memberId));
        expect(204, HttpMethod.POST, "/api/v1/auth/activate", null, json("token", link.token(), "password", PASSWORD, "policyVersion", "2026-01"));
        MvcResult login = expect(200, HttpMethod.POST, "/api/v1/auth/login", null, json("email", email, "password", PASSWORD));
        MvcResult duplicate = send(HttpMethod.POST, "/api/v1/members", admin, "{\"name\":\"Other\",\"email\":\"" + email + "\",\"phone\":\"912345671\"}");

        // Assert
        assertThat((String) read(added, "$.status")).isEqualTo("ACTIVE");
        assertThat((String) read(added, "$.levelId")).isEqualTo(second);
        assertThat((List<String>) read(added, "$.roles")).containsExactlyInAnyOrder("MEMBER", "COACH");
        assertThat((List<String>) read(withoutConsent, "$.fields")).containsExactly("consent");
        assertThat(before.get("consent_given_at")).isNull();
        assertThat(before.get("consent_policy_version")).isNull();
        Map<String, Object> after = jdbc.queryForMap("select consent_given_at, consent_policy_version from members where id = ?", UUID.fromString(memberId));
        assertThat(after.get("consent_given_at")).isNotNull();
        assertThat(after.get("consent_policy_version")).isEqualTo("2026-01");
        assertThat((String) read(login, "$.accessToken")).isNotBlank();
        assertThat(duplicate.getResponse().getStatus()).isEqualTo(409);
    }

    @Test
    void aDeactivatedMemberIsReactivatedAndCanSignInAndBookAgain() throws Exception {
        // Arrange
        TenantWorld w = seedWorld();
        expect(201, HttpMethod.POST, "/api/v1/members/" + w.spare().memberId() + "/subscriptions", w.adminToken(),
                "{\"planId\":\"" + w.planId() + "\",\"startDate\":\"2026-10-12\"}");
        expect(200, HttpMethod.POST, "/api/v1/members/" + w.spare().memberId() + "/deactivation", w.adminToken(), null);
        String spare = w.spare().token();
        MvcResult refused = send(HttpMethod.POST, "/api/v1/sessions/" + w.sessionId() + "/bookings", spare, null);

        // Act
        MvcResult reactivated = expect(200, HttpMethod.POST, "/api/v1/members/" + w.spare().memberId() + "/reactivation", w.adminToken(), null);
        MvcResult again = expect(200, HttpMethod.POST, "/api/v1/members/" + w.spare().memberId() + "/reactivation", w.adminToken(), null);
        String signedInAgain = read(expect(200, HttpMethod.POST, "/api/v1/auth/login", null, json("email", w.spare().email(), "password", PASSWORD)),
                "$.accessToken");
        MvcResult booked = send(HttpMethod.POST, "/api/v1/sessions/" + w.sessionId() + "/bookings", signedInAgain, null);

        // Assert
        assertThat(refused.getResponse().getStatus()).as("a deactivated member is signed out").isEqualTo(401);
        assertThat((String) read(reactivated, "$.status")).isEqualTo("ACTIVE");
        assertThat((String) read(again, "$.status")).isEqualTo("ACTIVE");
        assertThat(booked.getResponse().getStatus()).as(body(booked)).isEqualTo(201);
    }
}
