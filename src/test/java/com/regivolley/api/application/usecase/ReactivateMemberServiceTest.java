package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.ReactivateMemberCommand;
import com.regivolley.api.domain.exception.MemberAnonymisedException;
import com.regivolley.api.domain.exception.MemberModifiedConcurrentlyException;
import com.regivolley.api.domain.exception.MemberNotFoundException;
import com.regivolley.api.domain.exception.NotAllowedException;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.MemberStatus;
import com.regivolley.api.domain.repository.MemberRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.function.Executable;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.AdditionalAnswers.returnsFirstArg;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReactivateMemberServiceTest {

    @Mock
    private MemberRepository members;

    private final DirectTransactions transactions = new DirectTransactions();

    private Association association;
    private Member admin;
    private Member target;
    private ReactivateMemberUseCase useCase;

    @BeforeEach
    void setUp() {
        association = Data.association();
        admin = Data.admin(association);
        target = Data.member(association).deactivate();
        useCase = new ReactivateMemberService(members, transactions);
        lenient().when(members.save(any(Member.class))).thenAnswer(returnsFirstArg());
        lenient().when(members.findById(association.id(), admin.id())).thenReturn(Optional.of(admin));
        lenient().when(members.findById(association.id(), target.id())).thenReturn(Optional.of(target));
    }

    @Test
    void anAdministratorReactivatesADeactivatedMember() {
        // Arrange
        ReactivateMemberCommand command = new ReactivateMemberCommand(Data.actor(admin), target.id());

        // Act
        Member reactivated = useCase.execute(command);

        // Assert
        assertThat(reactivated.status()).isEqualTo(MemberStatus.ACTIVE);
        verify(members).save(reactivated);
    }

    @Test
    void reactivatingAnActiveMemberChangesNothing() {
        // Arrange
        Member active = target.reactivate();
        when(members.findById(association.id(), target.id())).thenReturn(Optional.of(active));

        // Act
        Member result = useCase.execute(new ReactivateMemberCommand(Data.actor(admin), target.id()));

        // Assert
        assertThat(result).isSameAs(active);
        verify(members, never()).save(any(Member.class));
    }

    @Test
    void anErasedMemberCannotComeBack() {
        // Arrange
        when(members.findById(association.id(), target.id())).thenReturn(Optional.of(target.erase(Clock.systemUTC())));
        Executable act = () -> useCase.execute(new ReactivateMemberCommand(Data.actor(admin), target.id()));

        // Act
        assertThrows(MemberAnonymisedException.class, act);

        // Assert
        verify(members, never()).save(any(Member.class));
    }

    @Test
    void aCoachCannotReactivateMembers() {
        // Arrange
        Member coach = Data.coach(association);
        when(members.findById(association.id(), coach.id())).thenReturn(Optional.of(coach));
        Executable act = () -> useCase.execute(new ReactivateMemberCommand(Data.actor(coach), target.id()));

        // Act
        assertThrows(NotAllowedException.class, act);

        // Assert
        verify(members, never()).save(any(Member.class));
    }

    @Test
    void aMemberOfAnotherAssociationIsNotFound() {
        // Arrange
        Member foreign = Data.member(Data.association());
        Executable act = () -> useCase.execute(new ReactivateMemberCommand(Data.actor(admin), foreign.id()));

        // Act
        assertThrows(MemberNotFoundException.class, act);

        // Assert
        verify(members, never()).save(any(Member.class));
    }

    @Test
    void retriesInANewTransactionOnAConflict() {
        // Arrange
        when(members.save(any(Member.class)))
                .thenThrow(new MemberModifiedConcurrentlyException(target.id()))
                .thenAnswer(returnsFirstArg());

        // Act
        Member reactivated = useCase.execute(new ReactivateMemberCommand(Data.actor(admin), target.id()));

        // Assert
        assertThat(reactivated.status()).isEqualTo(MemberStatus.ACTIVE);
        assertThat(transactions.opened()).isEqualTo(2);
    }
}
