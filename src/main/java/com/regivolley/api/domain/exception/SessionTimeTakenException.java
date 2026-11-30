package com.regivolley.api.domain.exception;

/**
 * Thrown when a session would start or run at a time the group already has another session: a group holds one session at a time,
 * and no two of its sessions start at the same instant (the cancelled ones included, which keep their place in the calendar).
 */
public class SessionTimeTakenException extends BusinessRuleException {

    public SessionTimeTakenException() {
        super("The group already has a session at that time");
    }
}
