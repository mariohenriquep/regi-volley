package com.regivolley.api.application.command;

import java.util.Objects;

/**
 * The token of an emailed activation link, the first password and, when the person ticked it, the version of the privacy policy
 * they accepted (null when they did not). Credentials: {@link #toString()} prints nothing.
 */
public record ActivateAccountCommand(String token, String password, String acceptedPolicyVersion) {

    public ActivateAccountCommand {
        Objects.requireNonNull(token, "token must not be null");
        Objects.requireNonNull(password, "password must not be null");
    }

    @Override
    public String toString() {
        return "ActivateAccountCommand[redacted]";
    }
}
