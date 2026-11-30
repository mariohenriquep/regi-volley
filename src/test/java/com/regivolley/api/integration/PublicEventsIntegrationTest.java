package com.regivolley.api.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Duration;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * US-25 and US-26 over the whole stack: administrators publish, edit and cancel their association's events, and anyone, without
 * an account, finds them by district and day across associations. "Now" is Monday 12 Oct 2026, 10:00 in Lisbon.
 */
class PublicEventsIntegrationTest extends AbstractApiIntegrationTest {

    private static String eventBody(String title, String date, String district, String registration) {
        return "{\"title\":\"" + title + "\",\"date\":\"" + date + "\",\"startTime\":\"21:00\",\"endTime\":\"02:00\","
                + "\"location\":\"Pavilhão\",\"district\":\"" + district + "\"," + registration + "}";
    }

    @Test
    void publishedEventsOfEveryAssociationAreListedForAnyoneByDistrictAndDay() throws Exception {
        // Arrange
        Tenant north = registerTenant();
        Tenant south = registerTenant();
        String party = read(expect(201, HttpMethod.POST, "/api/v1/events", north.admin().token(),
                eventBody("Year-end party " + unique(), "2027-12-11", "VILA_REAL", "\"registrationEmail\":\"Party@Example.org\"")), "$.id");
        String cup = read(expect(201, HttpMethod.POST, "/api/v1/events", south.admin().token(),
                eventBody("Spring cup", "2027-12-12", "FARO", "\"registrationLink\":\"https://example.org/cup\"")), "$.id");

        // Act
        MvcResult december = expect(200, HttpMethod.GET, "/api/v1/public/events?from=2027-12-01&to=2027-12-31", null, null);
        MvcResult faro = expect(200, HttpMethod.GET, "/api/v1/public/events?from=2027-12-01&to=2027-12-31&district=FARO", null, null);
        MvcResult ofNorth = expect(200, HttpMethod.GET, "/api/v1/public/events?from=2027-12-01&to=2027-12-31&association="
                + north.shortName(), null, null);
        MvcResult nextDayOnly = expect(200, HttpMethod.GET, "/api/v1/public/events?from=2027-12-12&to=2027-12-12", null, null);

        // Assert
        assertThat((List<String>) read(december, "$[*].id")).contains(party, cup);
        assertThat((List<String>) read(faro, "$[*].id")).contains(cup).doesNotContain(party);
        assertThat((List<String>) read(ofNorth, "$[*].id")).containsExactly(party);
        assertThat((String) read(ofNorth, "$[0].associationShortName")).isEqualTo(north.shortName());
        assertThat((String) read(ofNorth, "$[0].startsAt")).isEqualTo("2027-12-11T21:00:00Z");
        assertThat((String) read(ofNorth, "$[0].endsAt")).isEqualTo("2027-12-12T02:00:00Z");
        assertThat((String) read(ofNorth, "$[0].registrationEmail")).isEqualTo("party@example.org");
        assertThat((String) read(ofNorth, "$[0].districtName")).isEqualTo("Vila Real");
        // the party runs past midnight, so it is still on when the 12th starts
        assertThat((List<String>) read(nextDayOnly, "$[*].id")).contains(party, cup);
    }

    @Test
    void aCancelledEventStaysListedMarkedUntilItWouldHaveEndedAndThenDisappears() throws Exception {
        // Arrange
        Tenant tenant = registerTenant();
        String admin = tenant.admin().token();
        String id = read(expect(201, HttpMethod.POST, "/api/v1/events", admin,
                eventBody("Tournament", "2026-10-17", "LISBOA", "\"registrationLink\":\"https://example.org/t\"")), "$.id");
        String listing = "/api/v1/public/events?association=" + tenant.shortName();

        // Act
        MvcResult edited = expect(200, HttpMethod.PUT, "/api/v1/events/" + id, admin,
                eventBody("Autumn tournament", "2026-10-17", "LISBOA", "\"registrationLink\":\"https://example.org/autumn\""));
        expect(200, HttpMethod.POST, "/api/v1/events/" + id + "/cancellation", admin, null);
        MvcResult cancelledListing = expect(200, HttpMethod.GET, listing, null, null);
        MvcResult editAfterCancel = send(HttpMethod.PUT, "/api/v1/events/" + id, admin,
                eventBody("Again", "2026-10-17", "LISBOA", "\"registrationLink\":\"https://example.org/t\""));
        MvcResult adminList = expect(200, HttpMethod.GET, "/api/v1/events", admin, null);
        clock.advance(Duration.ofDays(6));
        MvcResult afterwards = expect(200, HttpMethod.GET, listing, null, null);

        // Assert
        assertThat((String) read(edited, "$.title")).isEqualTo("Autumn tournament");
        assertThat((List<String>) read(cancelledListing, "$[*].status")).containsExactly("CANCELLED");
        assertThat(editAfterCancel.getResponse().getStatus()).isEqualTo(422);
        assertThat(body(editAfterCancel)).contains("A cancelled event cannot be changed");
        assertThat((List<String>) read(afterwards, "$")).isEmpty();
        assertThat((List<String>) read(adminList, "$[*].id")).containsExactly(id);
    }

    @Test
    void onlyAnAdministratorPublishesAndThePastIsRefused() throws Exception {
        // Arrange
        Tenant tenant = registerTenant();
        Person member = joinAndActivate(tenant, "Rita Costa");
        String body = eventBody("Tournament", "2026-10-17", "LISBOA", "\"registrationLink\":\"https://example.org/t\"");

        // Act
        MvcResult byMember = send(HttpMethod.POST, "/api/v1/events", member.token(), body);
        MvcResult past = send(HttpMethod.POST, "/api/v1/events", tenant.admin().token(),
                eventBody("Old", "2026-10-11", "LISBOA", "\"registrationLink\":\"https://example.org/t\""));
        MvcResult both = send(HttpMethod.POST, "/api/v1/events", tenant.admin().token(), eventBody("Both", "2026-10-17", "LISBOA",
                "\"registrationLink\":\"https://example.org/t\",\"registrationEmail\":\"a@b.co\""));
        MvcResult anonymous = send(HttpMethod.POST, "/api/v1/events", null, body);

        // Assert
        assertThat(byMember.getResponse().getStatus()).isEqualTo(403);
        assertThat(past.getResponse().getStatus()).isEqualTo(422);
        assertThat((List<String>) read(past, "$.fields")).containsExactly("date");
        assertThat((List<String>) read(both, "$.fields")).containsExactly("registration");
        assertThat(anonymous.getResponse().getStatus()).isEqualTo(401);
    }
}
