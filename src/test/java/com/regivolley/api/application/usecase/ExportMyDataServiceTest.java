package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.MyDataExportQuery;
import com.regivolley.api.application.result.MemberDataExport;
import com.regivolley.api.domain.factory.PaymentFactory;
import com.regivolley.api.domain.factory.PlanFactory;
import com.regivolley.api.domain.factory.SubscriptionFactory;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Payment;
import com.regivolley.api.domain.model.entity.Plan;
import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.model.entity.Subscription;
import com.regivolley.api.domain.model.entity.TrainingGroup;
import com.regivolley.api.domain.model.entity.Venue;
import com.regivolley.api.domain.model.valueobject.BookingStatus;
import com.regivolley.api.domain.model.valueobject.Money;
import com.regivolley.api.domain.model.valueobject.PaymentMethod;
import com.regivolley.api.domain.model.valueobject.PlanTerms;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import com.regivolley.api.domain.repository.PaymentRepository;
import com.regivolley.api.domain.repository.PlanRepository;
import com.regivolley.api.domain.repository.SessionRepository;
import com.regivolley.api.domain.repository.SubscriptionRepository;
import com.regivolley.api.domain.repository.TrainingGroupRepository;
import com.regivolley.api.domain.repository.VenueRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** RGPD access: the caller's own data, everything the association holds, with names instead of ids. */
@ExtendWith(MockitoExtension.class)
class ExportMyDataServiceTest {

    @Mock
    private MemberRepository members;
    @Mock
    private AssociationRepository associations;
    @Mock
    private SubscriptionRepository subscriptions;
    @Mock
    private PaymentRepository payments;
    @Mock
    private PlanRepository plans;
    @Mock
    private SessionRepository sessions;
    @Mock
    private TrainingGroupRepository groups;
    @Mock
    private VenueRepository venues;

    private Association association;
    private Member member;
    private ExportMyDataService export;

    @BeforeEach
    void setUp() {
        association = Data.association();
        member = Data.atLevel(Data.member(association), association, "Intermediate");
        export = new ExportMyDataService(members, associations, subscriptions, payments, plans, sessions, groups, venues, Data.CLOCK);
        lenient().when(members.findById(association.id(), member.id())).thenReturn(Optional.of(member));
        lenient().when(associations.findById(association.id())).thenReturn(Optional.of(association));
    }

    @Test
    void containsTheMemberTheLevelHistorySubscriptionsWithPaymentsAndBookings() {
        // Arrange
        Plan plan = PlanFactory.create(association.id(), "Pack of 10", PlanTerms.pack(10, Set.of()), Money.ofCents(5000), 90);
        Subscription subscription = SubscriptionFactory.create(plan, member.id(), LocalDate.parse("2026-10-01"), List.of());
        Payment paid = PaymentFactory.create(subscription, Money.ofCents(2000), LocalDate.parse("2026-10-02"), PaymentMethod.CASH,
                member.id(), Data.CLOCK);
        Member coach = Data.coach(association);
        Venue venue = Data.venue(association, "Pavilion");
        TrainingGroup group = Data.groupAt(association, coach, venue, "Beginner", "Intermediate");
        Session session = Data.booked(Data.session(group, 12), member);
        when(subscriptions.findByMember(association.id(), member.id())).thenReturn(List.of(subscription));
        when(plans.findByIds(eq(association.id()), anyCollection())).thenReturn(List.of(plan));
        when(payments.findBySubscriptions(eq(association.id()), anyCollection())).thenReturn(List.of(paid));
        when(groups.findAllByAssociation(association.id())).thenReturn(List.of(group));
        when(venues.findAllByAssociation(association.id())).thenReturn(List.of(venue));
        when(sessions.findWithLiveBookingOverlapping(eq(association.id()), eq(member.id()), eq(member.joinedAt()), any()))
                .thenReturn(List.of(session));

        // Act
        MemberDataExport result = export.execute(new MyDataExportQuery(Data.actor(member)));

        // Assert
        assertThat(result.generatedAt()).isEqualTo(Data.NOW);
        assertThat(result.associationName()).isEqualTo("Club");
        assertThat(result.member()).isSameAs(member);
        assertThat(result.levelName()).isEqualTo("Intermediate");
        assertThat(result.levelHistory()).singleElement().satisfies(move -> {
            assertThat(move.fromLevel()).isEqualTo("Beginner");
            assertThat(move.toLevel()).isEqualTo("Intermediate");
        });
        assertThat(result.subscriptions()).singleElement().satisfies(record -> {
            assertThat(record.planName()).isEqualTo("Pack of 10");
            assertThat(record.payments()).containsExactly(paid);
        });
        assertThat(result.bookings()).singleElement().satisfies(booking -> {
            assertThat(booking.trainingGroupName()).contains("Group");
            assertThat(booking.venueName()).contains("Pavilion");
            assertThat(booking.status()).isEqualTo(BookingStatus.CONFIRMED);
        });
    }

    @Test
    void aMemberWithNothingElseGetsEmptyListsAndNoPlanOrPaymentQueries() {
        // Arrange
        when(subscriptions.findByMember(association.id(), member.id())).thenReturn(List.of());
        when(sessions.findWithLiveBookingOverlapping(any(), any(), any(), any())).thenReturn(List.of());

        // Act
        MemberDataExport result = export.execute(new MyDataExportQuery(Data.actor(member)));

        // Assert
        assertThat(result.subscriptions()).isEmpty();
        assertThat(result.bookings()).isEmpty();
        verify(members).findById(association.id(), member.id());
        org.mockito.Mockito.verifyNoInteractions(plans, payments);
    }

    @Test
    void aPlanThatIsGoneIsNamedAsSuchRatherThanDropped() {
        // Arrange
        Plan plan = PlanFactory.create(association.id(), "Old", PlanTerms.pack(5, Set.of()), Money.ofCents(2500), 30);
        Subscription subscription = SubscriptionFactory.create(plan, member.id(), LocalDate.parse("2026-09-01"), List.of());
        when(subscriptions.findByMember(association.id(), member.id())).thenReturn(List.of(subscription));
        when(plans.findByIds(eq(association.id()), anyCollection())).thenReturn(List.of());
        when(payments.findBySubscriptions(eq(association.id()), anyCollection())).thenReturn(List.of());
        when(sessions.findWithLiveBookingOverlapping(any(), any(), any(), any())).thenReturn(List.of());

        // Act
        MemberDataExport result = export.execute(new MyDataExportQuery(Data.actor(member)));

        // Assert
        assertThat(result.subscriptions()).singleElement()
                .satisfies(record -> assertThat(record.planName()).isEqualTo("(no longer available)"));
    }

    @Test
    void neverPrintsThePersonalData() {
        // Arrange
        when(subscriptions.findByMember(association.id(), member.id())).thenReturn(List.of());
        when(sessions.findWithLiveBookingOverlapping(any(), any(), any(), any())).thenReturn(List.of());
        MemberDataExport result = export.execute(new MyDataExportQuery(Data.actor(member)));

        // Act
        String printed = result.toString();

        // Assert
        assertThat(printed).doesNotContain(member.name()).doesNotContain(member.email().value());
    }
}
