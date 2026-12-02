package com.regivolley.api.infrastructure.notification;

import com.regivolley.api.domain.model.valueobject.Language;

import com.regivolley.api.application.identity.AccountLinkPurpose;

/**
 * The emails the application sends, each with its template ({@code mail/<template>.txt} and {@code .html}, and the Portuguese ones
 * under {@code mail/pt/}) and a fixed subject in each language (issue #117).
 * A subject never carries a value: an association or member name, written by a visitor, stays out of the header lines. The two
 * account-link notices also name the frontend route that handles their link - the one place where a link purpose is mapped to its
 * notice and its route.
 */
enum NoticeKind {
    ACTIVATION("activation", "Activate your RegiVolley account", "Ative a sua conta RegiVolley", "/activate"),
    PASSWORD_RESET("password-reset", "Reset your RegiVolley password", "Reponha a sua palavra-passe do RegiVolley", "/reset-password"),
    BOOKING_PROMOTED("booking-promoted", "You were moved up from the waitlist", "Saiu da lista de espera", null),
    SESSION_CANCELLED("session-cancelled", "A session you signed up for was cancelled", "Uma sessão que reservou foi cancelada", null),
    SESSION_RESCHEDULED("session-rescheduled", "A session you signed up for was moved", "Uma sessão que reservou mudou de hora", null),
    NO_SHOW_MEMBER("no-show-member", "You reached the monthly no-show limit", "Atingiu o limite mensal de faltas", null),
    NO_SHOW_ADMIN("no-show-admin", "A member reached the monthly no-show limit", "Um membro atingiu o limite mensal de faltas", null),
    JOIN_APPROVED("join-approved", "Your request to join was approved", "O seu pedido de adesão foi aprovado", null),
    JOIN_REJECTED("join-rejected", "Your request to join was not approved", "O seu pedido de adesão não foi aprovado", null);

    private final String template;
    private final String subject;
    private final String portugueseSubject;
    private final String path;

    NoticeKind(String template, String subject, String portugueseSubject, String path) {
        this.template = template;
        this.subject = subject;
        this.portugueseSubject = portugueseSubject;
        this.path = path;
    }

    static NoticeKind of(AccountLinkPurpose purpose) {
        return switch (purpose) {
            case ACTIVATION -> ACTIVATION;
            case PASSWORD_RESET -> PASSWORD_RESET;
        };
    }

    String template() {
        return template;
    }

    /** The fixed subject in the recipient's language (issue #117). */
    String subject(Language language) {
        return language == Language.PT ? portugueseSubject : subject;
    }

    /** The frontend route of an account-link notice, e.g. {@code /activate}. */
    String path() {
        if (path == null) {
            throw new IllegalStateException(name() + " has no link");
        }
        return path;
    }
}
