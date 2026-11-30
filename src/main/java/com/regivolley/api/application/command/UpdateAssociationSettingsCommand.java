package com.regivolley.api.application.command;

import java.util.Objects;

/**
 * An administrator changes their association's details and rules, all at once (US-01, RN-01, RN-03, RN-10, RN-11). The short name is
 * not here: it is the public address and never changes. {@code nif} may be null or blank (it is optional).
 */
public record UpdateAssociationSettingsCommand(Actor actor, String name, String nif, String locality, String contactEmail,
                                               int bookingWindowDays, int freeCancellationHours, int noShowLimit,
                                               int sessionGenerationWeeks) {

    public UpdateAssociationSettingsCommand {
        Objects.requireNonNull(actor, "actor must not be null");
    }

    /** The contact e-mail and the NIF identify the association, not a person, but stay out of logs like every typed value. */
    @Override
    public String toString() {
        return "UpdateAssociationSettingsCommand[actor=" + actor + ", redacted]";
    }
}
