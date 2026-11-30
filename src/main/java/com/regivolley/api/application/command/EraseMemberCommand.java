package com.regivolley.api.application.command;

import com.regivolley.api.domain.model.valueobject.MemberId;

import java.util.Objects;

/** An administrator erases a deactivated member's personal data at their request (RGPD). */
public record EraseMemberCommand(Actor actor, MemberId memberId) {

    public EraseMemberCommand {
        Objects.requireNonNull(actor, "actor must not be null");
        Objects.requireNonNull(memberId, "memberId must not be null");
    }
}
