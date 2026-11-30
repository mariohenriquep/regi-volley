package com.regivolley.api.application.result;

import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Payment;
import com.regivolley.api.domain.model.entity.Subscription;

import java.time.Instant;
import java.util.List;

/**
 * Everything one association holds about one member (RGPD access and portability): the member itself (contact details, consent,
 * status, roles, join date), the current level and its history by name, every subscription with its plan name and payments, and
 * every booking they hold or held since joining (cancelled ones are not kept by the system). Personal data: never logged.
 */
public record MemberDataExport(Instant generatedAt, String associationName, Member member, String levelName,
                               List<LevelMove> levelHistory, List<SubscriptionRecord> subscriptions, List<HistoryEntry> bookings) {

    public MemberDataExport {
        levelHistory = List.copyOf(levelHistory);
        subscriptions = List.copyOf(subscriptions);
        bookings = List.copyOf(bookings);
    }

    /** One level change, by level name. */
    public record LevelMove(String fromLevel, String toLevel, Instant changedAt) {
    }

    /** One subscription with the name of its plan and its payments and reversals, oldest first. */
    public record SubscriptionRecord(Subscription subscription, String planName, List<Payment> payments) {

        public SubscriptionRecord {
            payments = List.copyOf(payments);
        }
    }

    @Override
    public String toString() {
        return "MemberDataExport[memberId=" + member.id() + ", redacted]";
    }
}
