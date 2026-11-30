package com.regivolley.api.domain.exception;

/**
 * Thrown when an erasure is asked for a member who is still active (RGPD). Deactivation comes first: it cancels their future
 * bookings and keeps the last administrator, so the erasure itself never has to.
 */
public class MemberStillActiveException extends BusinessRuleException {

    public MemberStillActiveException() {
        super("Deactivate the member before erasing their personal data");
    }
}
