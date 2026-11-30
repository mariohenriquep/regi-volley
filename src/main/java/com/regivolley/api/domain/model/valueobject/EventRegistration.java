package com.regivolley.api.domain.model.valueobject;

import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.shared.ValueObject;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;
import java.util.Optional;

/**
 * How a visitor signs up for an event (US-25): registration is external, so the event carries either a web link or an email
 * address, never both and never neither. The link must be an absolute {@code https} or {@code http} address with a host, so the
 * public page never links to a script or a local file.
 */
public record EventRegistration(String link, EmailAddress email) implements ValueObject {

    public static final int MAX_LINK_LENGTH = 500;

    public EventRegistration {
        if ((link == null) == (email == null)) {
            throw new IllegalArgumentException("An event registration is either a link or an email address");
        }
        if (link != null) {
            requireWebLink(link);
        }
    }

    /** Reads what the administrator typed: one of the two, the other left empty. */
    public static EventRegistration of(String rawLink, String rawEmail) {
        boolean hasLink = rawLink != null && !rawLink.isBlank();
        boolean hasEmail = rawEmail != null && !rawEmail.isBlank();
        if (hasLink == hasEmail) {
            throw new InvalidFieldException("registration", hasLink
                    ? "Give either a registration link or an email address, not both"
                    : "Give a registration link or an email address");
        }
        if (hasLink) {
            return new EventRegistration(rawLink.trim(), null);
        }
        try {
            return new EventRegistration(null, EmailAddress.of(rawEmail));
        } catch (InvalidFieldException invalid) {
            throw new InvalidFieldException("registrationEmail", "The registration email address is not valid");
        }
    }

    public Optional<String> linkValue() {
        return Optional.ofNullable(link);
    }

    public Optional<EmailAddress> emailValue() {
        return Optional.ofNullable(email);
    }

    private static void requireWebLink(String link) {
        if (link.length() > MAX_LINK_LENGTH) {
            throw new InvalidFieldException("registrationLink",
                    "The registration link must have at most " + MAX_LINK_LENGTH + " characters");
        }
        try {
            URI uri = new URI(link);
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            if (!(scheme.equals("https") || scheme.equals("http")) || uri.getHost() == null || uri.getHost().isBlank()) {
                throw invalidLink();
            }
        } catch (URISyntaxException malformed) {
            throw invalidLink();
        }
    }

    private static InvalidFieldException invalidLink() {
        return new InvalidFieldException("registrationLink", "The registration link must be a web address starting with https://");
    }
}
