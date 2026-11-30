package com.regivolley.api.infrastructure.web.mapper;

import com.regivolley.api.application.command.Actor;
import com.regivolley.api.application.command.EraseMemberCommand;
import com.regivolley.api.application.command.MyDataExportQuery;
import com.regivolley.api.application.result.HistoryEntry;
import com.regivolley.api.application.result.MemberDataExport;
import com.regivolley.api.application.result.MemberErased;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Payment;
import com.regivolley.api.domain.model.valueobject.MemberId;
import com.regivolley.api.domain.model.valueobject.MemberRole;
import com.regivolley.api.domain.model.valueobject.PaymentId;
import com.regivolley.api.domain.model.valueobject.PhoneNumber;
import com.regivolley.api.infrastructure.web.dto.MemberDataExportResponse;
import com.regivolley.api.infrastructure.web.dto.MemberDataExportResponse.ExportedBooking;
import com.regivolley.api.infrastructure.web.dto.MemberDataExportResponse.ExportedConsent;
import com.regivolley.api.infrastructure.web.dto.MemberDataExportResponse.ExportedLevelMove;
import com.regivolley.api.infrastructure.web.dto.MemberDataExportResponse.ExportedPayment;
import com.regivolley.api.infrastructure.web.dto.MemberDataExportResponse.ExportedProfile;
import com.regivolley.api.infrastructure.web.dto.MemberDataExportResponse.ExportedSubscription;
import com.regivolley.api.infrastructure.web.dto.MemberErasureResponse;

import java.util.Comparator;
import java.util.UUID;

/** The RGPD export and erasure between the web DTOs and the use cases. */
public final class MemberDataWebMapper {

    /** The name the browser saves the export under. */
    public static final String EXPORT_FILE_NAME = "regivolley-my-data.json";

    private MemberDataWebMapper() {
    }

    public static MyDataExportQuery exportQuery(Actor caller) {
        return new MyDataExportQuery(caller);
    }

    public static EraseMemberCommand eraseCommand(Actor caller, UUID memberId) {
        return new EraseMemberCommand(caller, new MemberId(memberId));
    }

    public static MemberErasureResponse toResponse(MemberErased erased) {
        return new MemberErasureResponse(MemberWebMapper.toResponse(erased.member()), erased.credentialsErased());
    }

    public static MemberDataExportResponse toResponse(MemberDataExport export) {
        Member member = export.member();
        return new MemberDataExportResponse(
                export.generatedAt(),
                export.associationName(),
                new ExportedProfile(member.id().value(), member.name(), member.email().value(), member.phone().map(PhoneNumber::value).orElse(null)),
                member.consent().map(consent -> new ExportedConsent(consent.givenAt(), consent.policyVersion())).orElse(null),
                member.status().name(),
                member.roles().stream().sorted(Comparator.naturalOrder()).map(MemberRole::name).toList(),
                member.joinedAt(),
                export.levelName(),
                export.levelHistory().stream().map(move -> new ExportedLevelMove(move.fromLevel(), move.toLevel(), move.changedAt())).toList(),
                export.subscriptions().stream().map(MemberDataWebMapper::toView).toList(),
                export.bookings().stream().map(MemberDataWebMapper::toView).toList());
    }

    private static ExportedSubscription toView(MemberDataExport.SubscriptionRecord record) {
        var subscription = record.subscription();
        return new ExportedSubscription(subscription.id().value(), record.planName(), subscription.type().name(), subscription.startDate(),
                subscription.endDate(), subscription.price().cents(), subscription.paymentStatus().name(),
                record.payments().stream().map(MemberDataWebMapper::toView).toList());
    }

    private static ExportedPayment toView(Payment payment) {
        return new ExportedPayment(payment.id().value(), payment.amount().cents(), payment.method().name(), payment.paidOn(),
                payment.recordedAt(), payment.reversalOf().map(PaymentId::value).orElse(null));
    }

    private static ExportedBooking toView(HistoryEntry entry) {
        return new ExportedBooking(entry.bookingId().value(), entry.trainingGroupName().orElse(null), entry.venueName().orElse(null),
                entry.startsAt(), entry.endsAt(), entry.status().name());
    }
}
