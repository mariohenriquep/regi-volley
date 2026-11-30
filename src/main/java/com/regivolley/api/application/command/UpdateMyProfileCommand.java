package com.regivolley.api.application.command;

import java.util.Objects;

/** A member corrects their own name and phone. Personal data: {@link #toString()} prints the actor only. */
public record UpdateMyProfileCommand(Actor actor, String name, String phone) {

    public UpdateMyProfileCommand {
        Objects.requireNonNull(actor, "actor must not be null");
    }

    @Override
    public String toString() {
        return "UpdateMyProfileCommand[actor=" + actor + ", details redacted]";
    }
}
