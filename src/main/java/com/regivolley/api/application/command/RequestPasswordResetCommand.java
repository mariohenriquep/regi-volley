package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.Language;

import java.util.Objects;

/** "Send me a reset link" for this address, in {@code language}, the one of the page that asks (issue #117). Personal data: {@link #toString()} prints nothing. */
public record RequestPasswordResetCommand(String email, Language language) {

    public RequestPasswordResetCommand {
        Objects.requireNonNull(email, "email must not be null");
        Objects.requireNonNull(language, "language must not be null");
    }

    @Override
    public String toString() {
        return "RequestPasswordResetCommand[redacted]";
    }
}
