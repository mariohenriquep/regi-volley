package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.EraseMemberCommand;
import com.regivolley.api.application.port.CredentialsEraser;
import com.regivolley.api.application.result.MemberErased;
import com.regivolley.api.domain.exception.MemberNotFoundException;
import com.regivolley.api.domain.exception.MemberStillActiveException;
import com.regivolley.api.domain.exception.NotAllowedException;
import com.regivolley.api.domain.factory.JoinRequestFactory;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.JoinRequest;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.ContactDetails;
import com.regivolley.api.domain.model.valueobject.GdprConsent;
import com.regivolley.api.domain.model.valueobject.MemberId;
import com.regivolley.api.domain.model.valueobject.PhoneNumber;
import com.regivolley.api.domain.repository.JoinRequestRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.function.Executable;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** RGPD erasure on request: a deactivated member and their join requests are anonymised, then their sign-in goes. */
@ExtendWith(MockitoExtension.class)
class EraseMemberServiceTest {

    @Mock
    private MemberRepository members;
    @Mock
    private JoinRequestRepository joinRequests;
    @Mock
    private CredentialsEraser credentials;

    private Association association;
    private Member admin;
    private Member inactive;
    private EraseMemberService erase;

    @BeforeEach
    void setUp() {
        association = Data.association();
        admin = Data.admin(association);
        inactive = Data.member(association).deactivate();
        erase = new EraseMemberService(members, joinRequests, credentials, new DirectTransactions(), Data.CLOCK);
        lenient().when(members.findById(association.id(), admin.id())).thenReturn(Optional.of(admin));
        lenient().when(members.findById(association.id(), inactive.id())).thenReturn(Optional.of(inactive));
        lenient().when(members.save(any())).thenAnswer(call -> call.getArgument(0));
        lenient().when(joinRequests.save(any())).thenAnswer(call -> call.getArgument(0));
    }

    private EraseMemberCommand command(Member target) {
        return new EraseMemberCommand(Data.actor(admin), target.id());
    }

    private JoinRequest requestOf(Member member) {
        return JoinRequestFactory.create(association.id(),
                ContactDetails.of(member.name(), member.email(), PhoneNumber.of("912345678")),
                GdprConsent.record(true, "2026-01", Data.NOW), Data.CLOCK);
    }

    @Test
    void anonymisesTheMemberAndTheirJoinRequestsThenErasesTheirSignIn() {
        // Arrange
        JoinRequest approved = requestOf(inactive).approve(admin.id(), Data.CLOCK);
        when(joinRequests.findByEmail(association.id(), inactive.email())).thenReturn(List.of(approved));
        ArgumentCaptor<JoinRequest> savedRequest = ArgumentCaptor.forClass(JoinRequest.class);

        // Act
        MemberErased result = erase.execute(command(inactive));

        // Assert
        assertThat(result.member().isAnonymised()).isTrue();
        assertThat(result.member().id()).isEqualTo(inactive.id());
        assertThat(result.credentialsErased()).isTrue();
        verify(joinRequests).save(savedRequest.capture());
        assertThat(savedRequest.getValue().isAnonymised()).isTrue();
        verify(credentials).erase(association.id(), inactive.id());
    }

    @Test
    void anActiveMemberIsRefusedAndNothingChanges() {
        // Arrange
        Member active = Data.member(association);
        when(members.findById(association.id(), active.id())).thenReturn(Optional.of(active));
        Executable act = () -> erase.execute(command(active));

        // Act
        MemberStillActiveException ex = assertThrows(MemberStillActiveException.class, act);

        // Assert
        assertThat(ex.getMessage()).contains("Deactivate the member");
        verify(members, never()).save(any());
        verifyNoInteractions(credentials);
    }

    @Test
    void onlyAnAdministratorMayErase() {
        // Arrange
        Member plain = Data.member(association);
        when(members.findById(association.id(), plain.id())).thenReturn(Optional.of(plain));
        Executable act = () -> erase.execute(new EraseMemberCommand(Data.actor(plain), inactive.id()));

        // Act
        assertThrows(NotAllowedException.class, act);

        // Assert
        verify(members, never()).save(any());
        verifyNoInteractions(credentials);
    }

    @Test
    void aMemberOfAnotherAssociationIsNotFound() {
        // Arrange
        MemberId foreign = MemberId.generate();
        when(members.findById(association.id(), foreign)).thenReturn(Optional.empty());
        Executable act = () -> erase.execute(new EraseMemberCommand(Data.actor(admin), foreign));

        // Act
        assertThrows(MemberNotFoundException.class, act);

        // Assert
        verifyNoInteractions(credentials);
    }

    @Test
    void runningItAgainOnAnErasedMemberOnlyFinishesTheSignInStep() {
        // Arrange
        Member erased = inactive.erase(Data.CLOCK);
        when(members.findById(association.id(), inactive.id())).thenReturn(Optional.of(erased));

        // Act
        MemberErased result = erase.execute(command(inactive));

        // Assert
        assertThat(result.member()).isSameAs(erased);
        verify(members, never()).save(any());
        verifyNoInteractions(joinRequests);
        verify(credentials).erase(association.id(), inactive.id());
    }

    @Test
    void aFailedSignInStepIsReportedAndTheMemberStaysErased() {
        // Arrange
        doThrow(new IllegalStateException("db down")).when(credentials).erase(association.id(), inactive.id());

        // Act
        MemberErased result = erase.execute(command(inactive));

        // Assert
        assertThat(result.member().isAnonymised()).isTrue();
        assertThat(result.credentialsErased()).isFalse();
    }
}
