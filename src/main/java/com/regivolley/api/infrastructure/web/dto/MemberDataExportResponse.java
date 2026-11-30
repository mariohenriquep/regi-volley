package com.regivolley.api.infrastructure.web.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * A member's own data (RGPD access and portability), as the downloaded JSON file. Amounts are in cents. Personal data: never
 * printed ({@link #toString()}).
 */
public record MemberDataExportResponse(Instant generatedAt, String association, ExportedProfile profile, ExportedConsent consent, String status,
                                       List<String> roles, Instant joinedAt, String level, List<ExportedLevelMove> levelHistory,
                                       List<ExportedSubscription> subscriptions, List<ExportedBooking> bookings) {

    public record ExportedProfile(UUID memberId, String name, String email, String phone) {
    }

    public record ExportedConsent(Instant givenAt, String policyVersion) {
    }

    public record ExportedLevelMove(String from, String to, Instant changedAt) {
    }

    public record ExportedSubscription(UUID subscriptionId, String plan, String type, LocalDate startDate, LocalDate endDate,
                                   long priceCents, String paymentStatus, List<ExportedPayment> payments) {
    }

    public record ExportedPayment(UUID paymentId, long amountCents, String method, LocalDate paidOn, Instant recordedAt,
                              UUID reversalOf) {
    }

    public record ExportedBooking(UUID bookingId, String trainingGroup, String venue, Instant startsAt, Instant endsAt, String status) {
    }

    @Override
    public String toString() {
        return "MemberDataExportResponse[redacted]";
    }
}
