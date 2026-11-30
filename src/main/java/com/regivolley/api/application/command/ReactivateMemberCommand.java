package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.MemberId;

import java.util.Objects;

/** An administrator brings a deactivated member back (US-08): they can book again; cancelled bookings stay cancelled. */
public record ReactivateMemberCommand(Actor actor, MemberId memberId) {

    public ReactivateMemberCommand {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(memberId, "memberId must not be null");
    }
}
