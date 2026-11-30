package com.regivolley.api.application.command;

import java.util.Objects;
import java.util.UUID;

/**
 * A signed-in account changes its password: the account, the membership it is signed in with, the current password as proof and
 * the new one. Credentials: {@link #toString()} prints nothing.
 */
public record ChangePasswordCommand(UUID userId, Actor actor, String currentPassword, String newPassword) {

    public ChangePasswordCommand {
        Objects.requireNonNull(userId, "userId must not be null");
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(currentPassword, "currentPassword must not be null");
        Objects.requireNonNull(newPassword, "newPassword must not be null");
    }

    @Override
    public String toString() {
        return "ChangePasswordCommand[redacted]";
    }
}
