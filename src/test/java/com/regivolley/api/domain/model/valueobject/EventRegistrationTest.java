package com.regivolley.api.domain.model.valueobject;

import com.regivolley.api.domain.exception.InvalidFieldException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

/** US-25: sign-up for an event is external, by exactly one web link or email address. */
class EventRegistrationTest {

    @Test
    void aLinkIsKeptTrimmed() {
        // Arrange / Act
        EventRegistration registration = EventRegistration.of("  https://example.org/sign-up  ", "");

        // Assert
        assertThat(registration.linkValue()).contains("https://example.org/sign-up");
        assertThat(registration.emailValue()).isEmpty();
    }

    @Test
    void anEmailIsNormalised() {
        // Arrange / Act
        EventRegistration registration = EventRegistration.of(null, " Events@Example.ORG ");

        // Assert
        assertThat(registration.emailValue()).contains(new EmailAddress("events@example.org"));
        assertThat(registration.linkValue()).isEmpty();
    }

    @Test
    void neitherIsRefusedOnRegistration() {
        // Arrange / Act
        InvalidFieldException thrown = assertThrows(InvalidFieldException.class, () -> EventRegistration.of(" ", null));

        // Assert
        assertThat(thrown.field()).isEqualTo("registration");
        assertThat(thrown.getMessage()).isEqualTo("Give a registration link or an email address");
    }

    @Test
    void bothAreRefusedOnRegistration() {
        // Arrange / Act
        InvalidFieldException thrown = assertThrows(InvalidFieldException.class,
                () -> EventRegistration.of("https://example.org", "a@b.co"));

        // Assert
        assertThat(thrown.field()).isEqualTo("registration");
        assertThat(thrown.getMessage()).contains("not both");
    }

    @ParameterizedTest
    @ValueSource(strings = {"javascript:alert(1)", "ftp://example.org/x", "example.org/sign-up", "https://", "file:///etc/passwd",
            "https://exa mple.org"})
    void aLinkThatIsNotAWebAddressIsRefused(String link) {
        // Arrange / Act
        InvalidFieldException thrown = assertThrows(InvalidFieldException.class, () -> EventRegistration.of(link, null));

        // Assert
        assertThat(thrown.field()).isEqualTo("registrationLink");
    }

    @Test
    void aPlainHttpLinkIsAccepted() {
        // Arrange / Act
        EventRegistration registration = EventRegistration.of("http://club.example.pt/torneio", null);

        // Assert
        assertThat(registration.linkValue()).contains("http://club.example.pt/torneio");
    }

    @Test
    void aLinkOverTheLimitIsRefused() {
        // Arrange
        String link = "https://example.org/" + "a".repeat(EventRegistration.MAX_LINK_LENGTH);

        // Act
        InvalidFieldException thrown = assertThrows(InvalidFieldException.class, () -> EventRegistration.of(link, null));

        // Assert
        assertThat(thrown.field()).isEqualTo("registrationLink");
    }

    @Test
    void aMalformedEmailIsRefusedOnTheEmailField() {
        // Arrange / Act
        InvalidFieldException thrown = assertThrows(InvalidFieldException.class, () -> EventRegistration.of(null, "not-an-email"));

        // Assert
        assertThat(thrown.field()).isEqualTo("registrationEmail");
    }

    @Test
    void theRecordItselfHoldsExactlyOne() {
        // Arrange
        EmailAddress email = new EmailAddress("a@b.co");

        // Act / Assert
        assertThrows(IllegalArgumentException.class, () -> new EventRegistration(null, null));
        assertThrows(IllegalArgumentException.class, () -> new EventRegistration("https://example.org", email));
    }
}
