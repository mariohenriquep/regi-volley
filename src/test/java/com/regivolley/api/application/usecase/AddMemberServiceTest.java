package com.regivolley.api.application.usecase;

import com.regivolley.api.application.port.LanguagePreferenceStore;
import com.regivolley.api.domain.model.valueobject.Language;
import com.regivolley.api.application.command.AddMemberCommand;
import com.regivolley.api.application.port.AccountProvisioner;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.exception.LevelNotFoundException;
import com.regivolley.api.domain.exception.MemberEmailAlreadyUsedException;
import com.regivolley.api.domain.exception.NotAllowedException;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.EmailAddress;
import com.regivolley.api.domain.model.valueobject.LevelId;
import com.regivolley.api.domain.model.valueobject.MemberRole;
import com.regivolley.api.domain.model.valueobject.MemberStatus;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.function.Executable;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.AdditionalAnswers.returnsFirstArg;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AddMemberServiceTest {

    private static final String EMAIL = "rita@example.com";

    @Mock
    private LanguagePreferenceStore languages;
    @Mock
    private AssociationRepository associations;
    @Mock
    private MemberRepository members;
    @Mock
    private AccountProvisioner provisioner;

    private final DirectTransactions transactions = new DirectTransactions();

    private Association association;
    private Member admin;
    private AddMemberUseCase useCase;

    @BeforeEach
    void setUp() {
        association = Data.association();
        admin = Data.admin(association);
        useCase = new AddMemberService(associations, members, provisioner, languages, transactions, Data.CLOCK);
        lenient().when(associations.findById(association.id())).thenReturn(Optional.of(association));
        lenient().when(members.findById(association.id(), admin.id())).thenReturn(Optional.of(admin));
        lenient().when(members.findByEmail(any(), any())).thenReturn(Optional.empty());
        lenient().when(members.save(any(Member.class))).thenAnswer(returnsFirstArg());
    }

    private AddMemberCommand command(Member actor, LevelId level, boolean coach) {
        return new AddMemberCommand(Data.actor(actor), " Rita Costa ", EMAIL, "912 345 678", level, coach, Language.EN);
    }

    @Test
    void anAdministratorAddsAnActiveMemberAtTheEntryLevelWithoutConsentAndSendsTheActivationLinkAfterTheCommit() {
        // Arrange / Act
        Member added = useCase.execute(command(admin, null, false));

        // Assert
        assertThat(added.name()).isEqualTo("Rita Costa");
        assertThat(added.email()).isEqualTo(EmailAddress.of(EMAIL));
        assertThat(added.status()).isEqualTo(MemberStatus.ACTIVE);
        assertThat(added.levelId()).isEqualTo(association.entryLevelId());
        assertThat(added.levelChanges()).isEmpty();
        assertThat(added.roles()).containsExactly(MemberRole.MEMBER);
        assertThat(added.consent()).isEmpty();
        assertThat(added.joinedAt()).isEqualTo(Data.NOW);
        var order = inOrder(members, provisioner);
        order.verify(members).save(added);
        order.verify(provisioner).provision(association.id(), added.id(), added.email());
    }

    @Test
    void anotherLevelIsRecordedAsAMoveByTheAdministrator() {
        // Arrange
        LevelId intermediate = Data.level(association, "Intermediate");

        // Act
        Member added = useCase.execute(command(admin, intermediate, false));

        // Assert
        assertThat(added.levelId()).isEqualTo(intermediate);
        assertThat(added.levelChanges()).singleElement().satisfies(change -> {
            assertThat(change.to()).isEqualTo(intermediate);
            assertThat(change.changedBy()).isEqualTo(admin.id());
        });
    }

    @Test
    void aCoachIsAddedWithBothRoles() {
        // Arrange / Act
        Member added = useCase.execute(command(admin, null, true));

        // Assert
        assertThat(added.roles()).containsExactlyInAnyOrder(MemberRole.MEMBER, MemberRole.COACH);
        assertThat(added.canCoach()).isTrue();
    }

    @Test
    void anAddressAnotherMemberUsesIsRefused() {
        // Arrange
        Member existing = Data.member(association).deactivate();
        when(members.findByEmail(association.id(), EmailAddress.of(EMAIL))).thenReturn(Optional.of(existing));
        Executable act = () -> useCase.execute(command(admin, null, false));

        // Act
        assertThrows(MemberEmailAlreadyUsedException.class, act);

        // Assert
        verify(members, never()).save(any(Member.class));
        verifyNoInteractions(provisioner);
    }

    @Test
    void aLevelOfAnotherAssociationIsRefused() {
        // Arrange
        LevelId foreign = Data.association().entryLevelId();
        Executable act = () -> useCase.execute(command(admin, foreign, false));

        // Act
        assertThrows(LevelNotFoundException.class, act);

        // Assert
        verify(members, never()).save(any(Member.class));
    }

    @Test
    void invalidContactDetailsAreRefusedBeforeAnythingIsRead() {
        // Arrange
        AddMemberCommand bad = new AddMemberCommand(Data.actor(admin), "Rita", "not-an-email", "912345678", null, false, Language.EN);

        // Act
        InvalidFieldException refused = assertThrows(InvalidFieldException.class, () -> useCase.execute(bad));

        // Assert
        assertThat(refused.field()).isEqualTo("email");
        verifyNoInteractions(members, provisioner);
    }

    @Test
    void aCoachCannotAddMembers() {
        // Arrange
        Member coach = Data.coach(association);
        when(members.findById(association.id(), coach.id())).thenReturn(Optional.of(coach));
        Executable act = () -> useCase.execute(command(coach, null, false));

        // Act
        assertThrows(NotAllowedException.class, act);

        // Assert
        verify(members, never()).save(any(Member.class));
        verifyNoInteractions(provisioner);
    }

    @Test
    void aFailedActivationLinkDoesNotUndoTheMember() {
        // Arrange
        doThrow(new IllegalStateException("smtp down")).when(provisioner).provision(any(), any(), any());

        // Act
        Member added = useCase.execute(command(admin, null, false));

        // Assert
        verify(members).save(added);
    }

    @Test
    void theCommandNeverPrintsTheContactDetails() {
        // Arrange / Act
        String text = command(admin, null, false).toString();

        // Assert
        assertThat(text).doesNotContain("Rita").doesNotContain(EMAIL).doesNotContain("912");
    }

    @Test
    void theNewMembersLanguageStartsAsTheAdministratorsSoTheActivationMailIsReadable() {
        // Arrange
        AddMemberCommand command = new AddMemberCommand(Data.actor(admin), "Rita Costa", EMAIL, "912345678", null, false, Language.PT);

        // Act
        Member added = useCase.execute(command);

        // Assert
        var order = inOrder(languages, provisioner);
        order.verify(languages).rememberForMember(association.id(), added.id(), Language.PT);
        order.verify(provisioner).provision(association.id(), added.id(), added.email());
    }
}
