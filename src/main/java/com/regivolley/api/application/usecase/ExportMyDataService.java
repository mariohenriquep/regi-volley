package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.MyDataExportQuery;
import com.regivolley.api.application.result.HistoryEntry;
import com.regivolley.api.application.result.MemberDataExport;
import com.regivolley.api.application.result.MemberDataExport.LevelMove;
import com.regivolley.api.application.result.MemberDataExport.SubscriptionRecord;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Level;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Payment;
import com.regivolley.api.domain.model.entity.Plan;
import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.model.entity.Subscription;
import com.regivolley.api.domain.model.entity.TrainingGroup;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.LevelId;
import com.regivolley.api.domain.model.valueobject.PlanId;
import com.regivolley.api.domain.model.valueobject.SubscriptionId;
import com.regivolley.api.domain.model.valueobject.TrainingGroupId;
import com.regivolley.api.domain.model.valueobject.VenueId;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import com.regivolley.api.domain.repository.PaymentRepository;
import com.regivolley.api.domain.repository.PlanRepository;
import com.regivolley.api.domain.repository.SessionRepository;
import com.regivolley.api.domain.repository.SubscriptionRepository;
import com.regivolley.api.domain.repository.TrainingGroupRepository;
import com.regivolley.api.domain.repository.VenueRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * RGPD access and portability: everything the caller's association holds about the caller, and only the caller (tenant and member
 * from the token, no id to ask for anyone else). Read-only. Bookings run from the day they joined to the end of the generated
 * schedule; names that can no longer be found (a removed level, plan, group or venue) are shown as such rather than dropped, so the
 * export never hides a record. One audit line, ids only: the content is personal data and is never logged.
 */
@Service
public class ExportMyDataService implements ExportMyDataUseCase {

    static final String UNKNOWN = "(no longer available)";

    private static final Logger LOG = LoggerFactory.getLogger(ExportMyDataService.class);

    /** Sessions are generated at most 12 weeks ahead (RN-01); a year ahead covers every future booking. */
    private static final Duration HORIZON = Duration.ofDays(366);

    private final MemberRepository members;
    private final AssociationRepository associations;
    private final SubscriptionRepository subscriptions;
    private final PaymentRepository payments;
    private final PlanRepository plans;
    private final SessionRepository sessions;
    private final TrainingGroupRepository groups;
    private final VenueRepository venues;
    private final Clock clock;

    public ExportMyDataService(MemberRepository members, AssociationRepository associations, SubscriptionRepository subscriptions,
                               PaymentRepository payments, PlanRepository plans, SessionRepository sessions,
                               TrainingGroupRepository groups, VenueRepository venues, Clock clock) {
        this.members = members;
        this.associations = associations;
        this.subscriptions = subscriptions;
        this.payments = payments;
        this.plans = plans;
        this.sessions = sessions;
        this.groups = groups;
        this.venues = venues;
        this.clock = clock;
    }

    @Override
    public MemberDataExport execute(MyDataExportQuery query) {
        AssociationId associationId = query.actor().associationId();
        Member member = Lookups.member(members, associationId, query.actor().memberId());
        Association association = Lookups.association(associations, associationId);
        Instant now = clock.instant();

        Map<LevelId, String> levelNames = association.levels().stream().collect(Collectors.toMap(Level::id, Level::name));
        List<LevelMove> levelHistory = member.levelChanges().stream()
                .map(change -> new LevelMove(nameOf(levelNames, change.from()), nameOf(levelNames, change.to()), change.changedAt()))
                .toList();

        MemberDataExport export = new MemberDataExport(now, association.name(), member, nameOf(levelNames, member.levelId()),
                levelHistory, subscriptionsOf(associationId, member), bookingsOf(associationId, member, now));
        LOG.info("Personal data exported: associationId={} memberId={} subscriptions={} bookings={}", associationId, member.id(),
                export.subscriptions().size(), export.bookings().size());
        return export;
    }

    private List<SubscriptionRecord> subscriptionsOf(AssociationId associationId, Member member) {
        List<Subscription> held = subscriptions.findByMember(associationId, member.id()).stream()
                .sorted(Comparator.comparing(Subscription::startDate))
                .toList();
        if (held.isEmpty()) {
            return List.of();
        }
        Set<PlanId> planIds = held.stream().map(Subscription::planId).collect(Collectors.toSet());
        Map<PlanId, String> planNames = plans.findByIds(associationId, planIds).stream()
                .collect(Collectors.toMap(Plan::id, Plan::name));
        Map<SubscriptionId, List<Payment>> paymentsBySubscription = payments
                .findBySubscriptions(associationId, held.stream().map(Subscription::id).toList()).stream()
                .sorted(Comparator.comparing(Payment::recordedAt))
                .collect(Collectors.groupingBy(Payment::subscriptionId));
        return held.stream()
                .map(subscription -> new SubscriptionRecord(subscription, planNames.getOrDefault(subscription.planId(), UNKNOWN),
                        paymentsBySubscription.getOrDefault(subscription.id(), List.of())))
                .toList();
    }

    private List<HistoryEntry> bookingsOf(AssociationId associationId, Member member, Instant now) {
        Map<TrainingGroupId, TrainingGroup> groupsById = groups.findAllByAssociation(associationId).stream()
                .collect(Collectors.toMap(TrainingGroup::id, Function.identity(), (first, second) -> first));
        Map<VenueId, String> venueNames = Names.ofVenues(venues, associationId);
        return sessions.findWithLiveBookingOverlapping(associationId, member.id(), member.joinedAt(), now.plus(HORIZON)).stream()
                .sorted(Comparator.comparing(Session::startsAt))
                .flatMap(session -> session.liveBookingOf(member.id()).stream().map(booking -> {
                    Optional<TrainingGroup> group = Optional.ofNullable(groupsById.get(session.trainingGroupId()));
                    return new HistoryEntry(session.id(), session.trainingGroupId(), group.map(TrainingGroup::name),
                            group.map(TrainingGroup::venueId).map(venueNames::get), session.startsAt(), session.endsAt(),
                            booking.id(), booking.status());
                }))
                .toList();
    }

    private static String nameOf(Map<LevelId, String> levelNames, LevelId id) {
        return id == null ? null : levelNames.getOrDefault(id, UNKNOWN);
    }
}
