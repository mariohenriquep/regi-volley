package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.RescheduleSessionCommand;
import com.regivolley.api.domain.exception.InvalidScheduleException;
import com.regivolley.api.domain.exception.NotAllowedException;
import com.regivolley.api.domain.exception.SessionModifiedConcurrentlyException;
import com.regivolley.api.domain.exception.SessionNotFoundException;
import com.regivolley.api.domain.exception.SessionTimeTakenException;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.model.entity.TrainingGroup;
import com.regivolley.api.domain.port.Notifier;
import com.regivolley.api.domain.repository.MemberRepository;
import com.regivolley.api.domain.repository.SessionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.function.Executable;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.AdditionalAnswers.returnsFirstArg;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RescheduleSessionServiceTest {

    /** Thursday 15 October 2026, 20:00 in Lisbon (summer time): 19:00Z. */
    private static final LocalDate THURSDAY = LocalDate.of(2026, 10, 15);
    private static final Instant THURSDAY_8PM = Instant.parse("2026-10-15T19:00:00Z");

    @Mock
    private SessionRepository sessions;
    @Mock
    private MemberRepository members;
    @Mock
    private Notifier notifier;

    private final DirectTransactions transactions = new DirectTransactions();

    private Association association;
    private Member coach;
    private Member ana;
    private Member rui;
    private TrainingGroup group;
    private Session session;
    private RescheduleSessionUseCase useCase;

    @BeforeEach
    void setUp() {
        association = Data.association();
        coach = Data.coach(association);
        ana = Data.member(association);
        rui = Data.member(association);
        group = Data.group(association, coach, "Beginner");
        session = Data.booked(Data.booked(Data.session(group, 1), ana), rui);
        useCase = new RescheduleSessionService(sessions, members, transactions, notifier, Data.CLOCK);
        lenient().when(sessions.save(any(Session.class))).thenAnswer(returnsFirstArg());
        lenient().when(sessions.findById(association.id(), session.id())).thenReturn(Optional.of(session));
        lenient().when(sessions.findByTrainingGroupStartingBetween(eq(association.id()), eq(group.id()), any(), any()))
                .thenReturn(List.of(session));
        lenient().when(members.findById(association.id(), coach.id())).thenReturn(Optional.of(coach));
    }

    private RescheduleSessionCommand to(Member actor, LocalDate date, int hour, int minutes) {
        return new RescheduleSessionCommand(Data.actor(actor), session.id(), date, LocalTime.of(hour, 0), minutes);
    }

    @Test
    void theCoachMovesTheSessionKeepsTheBookingsAndTellsEveryoneBookedAfterTheCommit() {
        // Arrange
        Instant before = session.startsAt();

        // Act
        Session moved = useCase.execute(to(coach, THURSDAY, 20, 60));

        // Assert
        assertThat(moved.startsAt()).isEqualTo(THURSDAY_8PM);
        assertThat(moved.endsAt()).isEqualTo(THURSDAY_8PM.plus(Duration.ofMinutes(60)));
        assertThat(moved.bookings()).isEqualTo(session.bookings());
        verify(sessions).save(moved);
        verify(notifier).sessionRescheduled(association.id(), session.id(), ana.id(), before);
        verify(notifier).sessionRescheduled(association.id(), session.id(), rui.id(), before);
    }

    @Test
    void anAdministratorMayMoveAnySession() {
        // Arrange
        Member admin = Data.admin(association);
        when(members.findById(association.id(), admin.id())).thenReturn(Optional.of(admin));

        // Act
        Session moved = useCase.execute(to(admin, THURSDAY, 20, 90));

        // Assert
        assertThat(moved.startsAt()).isEqualTo(THURSDAY_8PM);
    }

    @Test
    void theSameTimeChangesNothingAndTellsNobody() {
        // Arrange
        Session atNine = Data.session(group, THURSDAY_8PM, 12);
        when(sessions.findById(association.id(), atNine.id())).thenReturn(Optional.of(atNine));

        // Act
        Session same = useCase.execute(new RescheduleSessionCommand(Data.actor(coach), atNine.id(), THURSDAY, LocalTime.of(20, 0), 90));

        // Assert
        assertThat(same).isSameAs(atNine);
        verify(sessions, never()).save(any(Session.class));
        verifyNoInteractions(notifier);
    }

    @Test
    void aTimeTheGroupAlreadyUsesIsRefused() {
        // Arrange
        Session other = Data.session(group, THURSDAY_8PM.minus(Duration.ofMinutes(30)), 12);
        when(sessions.findByTrainingGroupStartingBetween(eq(association.id()), eq(group.id()), any(), any()))
                .thenReturn(List.of(session, other));
        Executable act = () -> useCase.execute(to(coach, THURSDAY, 20, 60));

        // Act
        assertThrows(SessionTimeTakenException.class, act);

        // Assert
        verify(sessions, never()).save(any(Session.class));
        verifyNoInteractions(notifier);
    }

    @Test
    void aLengthTheScheduleWouldNotTakeIsRefusedBeforeAnythingIsRead() {
        // Arrange
        Executable act = () -> useCase.execute(to(coach, THURSDAY, 20, 300));

        // Act
        assertThrows(InvalidScheduleException.class, act);

        // Assert
        verifyNoInteractions(sessions, notifier);
    }

    @Test
    void aCoachOfAnotherSessionAndAPlainMemberAreNotAllowed() {
        // Arrange
        Member otherCoach = Data.coach(association);
        when(members.findById(association.id(), otherCoach.id())).thenReturn(Optional.of(otherCoach));
        when(members.findById(association.id(), ana.id())).thenReturn(Optional.of(ana));

        // Act
        assertThrows(NotAllowedException.class, () -> useCase.execute(to(otherCoach, THURSDAY, 20, 60)));
        assertThrows(NotAllowedException.class, () -> useCase.execute(to(ana, THURSDAY, 20, 60)));

        // Assert
        verify(sessions, never()).save(any(Session.class));
    }

    @Test
    void aSessionOfAnotherAssociationIsNotFound() {
        // Arrange
        Session foreign = Data.session(Data.group(Data.association(), coach, "Beginner"), 12);
        Executable act = () -> useCase.execute(new RescheduleSessionCommand(Data.actor(coach), foreign.id(), THURSDAY, LocalTime.of(20, 0), 60));

        // Act
        assertThrows(SessionNotFoundException.class, act);

        // Assert
        verify(sessions, never()).save(any(Session.class));
    }

    @Test
    void retriesInANewTransactionOnAConflictAndNotifiesOnce() {
        // Arrange
        when(sessions.save(any(Session.class)))
                .thenThrow(new SessionModifiedConcurrentlyException(session.id()))
                .thenAnswer(returnsFirstArg());

        // Act
        useCase.execute(to(coach, THURSDAY, 20, 60));

        // Assert
        assertThat(transactions.opened()).isEqualTo(2);
        verify(notifier).sessionRescheduled(association.id(), session.id(), ana.id(), session.startsAt());
    }
}
