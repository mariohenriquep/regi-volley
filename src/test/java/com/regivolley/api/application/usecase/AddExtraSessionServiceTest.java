package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.AddExtraSessionCommand;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.exception.NotAllowedException;
import com.regivolley.api.domain.exception.SessionTimeTakenException;
import com.regivolley.api.domain.exception.TrainingGroupArchivedException;
import com.regivolley.api.domain.exception.TrainingGroupNotFoundException;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.model.entity.TrainingGroup;
import com.regivolley.api.domain.model.valueobject.SessionStatus;
import com.regivolley.api.domain.repository.MemberRepository;
import com.regivolley.api.domain.repository.SessionRepository;
import com.regivolley.api.domain.repository.TrainingGroupRepository;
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
class AddExtraSessionServiceTest {

    /** Saturday 17 October 2026, 10:00 in Lisbon (summer time): 09:00Z. */
    private static final LocalDate SATURDAY = LocalDate.of(2026, 10, 17);
    private static final Instant SATURDAY_10AM = Instant.parse("2026-10-17T09:00:00Z");

    @Mock
    private SessionRepository sessions;
    @Mock
    private TrainingGroupRepository groups;
    @Mock
    private MemberRepository members;

    private final DirectTransactions transactions = new DirectTransactions();

    private Association association;
    private Member coach;
    private TrainingGroup group;
    private AddExtraSessionUseCase useCase;

    @BeforeEach
    void setUp() {
        association = Data.association();
        coach = Data.coach(association);
        group = Data.group(association, coach, "Beginner");
        useCase = new AddExtraSessionService(sessions, groups, members, transactions, Data.CLOCK);
        lenient().when(sessions.save(any(Session.class))).thenAnswer(returnsFirstArg());
        lenient().when(groups.findById(association.id(), group.id())).thenReturn(Optional.of(group));
        lenient().when(members.findById(association.id(), coach.id())).thenReturn(Optional.of(coach));
        lenient().when(sessions.findByTrainingGroupStartingBetween(eq(association.id()), eq(group.id()), any(), any())).thenReturn(List.of());
    }

    private AddExtraSessionCommand on(Member actor, LocalDate date, Integer capacity) {
        return new AddExtraSessionCommand(Data.actor(actor), group.id(), date, LocalTime.of(10, 0), 120, capacity);
    }

    @Test
    void theCoachAddsAnExtraSessionWithTheGroupsCapacityAndCoach() {
        // Arrange / Act
        Session added = useCase.execute(on(coach, SATURDAY, null));

        // Assert
        assertThat(added.startsAt()).isEqualTo(SATURDAY_10AM);
        assertThat(added.endsAt()).isEqualTo(SATURDAY_10AM.plus(Duration.ofHours(2)));
        assertThat(added.capacity()).isEqualTo(group.defaultCapacity());
        assertThat(added.coachId()).isEqualTo(coach.id());
        assertThat(added.trainingGroupId()).isEqualTo(group.id());
        assertThat(added.status()).isEqualTo(SessionStatus.SCHEDULED);
        assertThat(added.isExtra()).isTrue();
        verify(sessions).save(added);
    }

    @Test
    void anAdministratorChoosesTheSeats() {
        // Arrange
        Member admin = Data.admin(association);
        when(members.findById(association.id(), admin.id())).thenReturn(Optional.of(admin));

        // Act
        Session added = useCase.execute(on(admin, SATURDAY, 18));

        // Assert
        assertThat(added.capacity()).isEqualTo(18);
    }

    @Test
    void aTimeInThePastIsRefusedBeforeAnythingIsRead() {
        // Arrange
        Executable act = () -> useCase.execute(on(coach, LocalDate.of(2026, 10, 10), null));

        // Act
        InvalidFieldException refused = assertThrows(InvalidFieldException.class, act);

        // Assert
        assertThat(refused.field()).isEqualTo("date");
        verifyNoInteractions(sessions, groups);
    }

    @Test
    void aClashWithAnotherSessionOfTheGroupIsRefused() {
        // Arrange
        when(sessions.findByTrainingGroupStartingBetween(eq(association.id()), eq(group.id()), any(), any()))
                .thenReturn(List.of(Data.session(group, SATURDAY_10AM.plus(Duration.ofHours(1)), 12)));

        // Act
        assertThrows(SessionTimeTakenException.class, () -> useCase.execute(on(coach, SATURDAY, null)));

        // Assert
        verify(sessions, never()).save(any(Session.class));
    }

    @Test
    void anArchivedGroupGetsNoSession() {
        // Arrange
        when(groups.findById(association.id(), group.id())).thenReturn(Optional.of(group.archive()));

        // Act
        assertThrows(TrainingGroupArchivedException.class, () -> useCase.execute(on(coach, SATURDAY, null)));

        // Assert
        verify(sessions, never()).save(any(Session.class));
    }

    @Test
    void theCoachOfAnotherGroupAndAPlainMemberAreNotAllowed() {
        // Arrange
        Member otherCoach = Data.coach(association);
        Member member = Data.member(association);
        when(members.findById(association.id(), otherCoach.id())).thenReturn(Optional.of(otherCoach));
        when(members.findById(association.id(), member.id())).thenReturn(Optional.of(member));

        // Act
        assertThrows(NotAllowedException.class, () -> useCase.execute(on(otherCoach, SATURDAY, null)));
        assertThrows(NotAllowedException.class, () -> useCase.execute(on(member, SATURDAY, null)));

        // Assert
        verify(sessions, never()).save(any(Session.class));
    }

    @Test
    void aGroupOfAnotherAssociationIsNotFound() {
        // Arrange
        TrainingGroup foreign = Data.group(Data.association(), coach, "Beginner");
        Executable act = () -> useCase.execute(new AddExtraSessionCommand(Data.actor(coach), foreign.id(), SATURDAY, LocalTime.of(10, 0), 60, null));

        // Act
        assertThrows(TrainingGroupNotFoundException.class, act);

        // Assert
        verify(sessions, never()).save(any(Session.class));
    }
}
