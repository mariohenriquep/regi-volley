package com.regivolley.api.application.usecase;

import static org.mockito.ArgumentMatchers.eq;
import com.regivolley.api.application.port.LanguagePreferenceStore;
import com.regivolley.api.domain.model.valueobject.Language;
import com.regivolley.api.application.command.RegisterAssociationCommand;
import com.regivolley.api.application.exception.RateLimitExceededException;
import com.regivolley.api.application.port.AccountProvisioner;
import com.regivolley.api.application.port.AttemptThrottle;
import com.regivolley.api.application.result.AssociationRegistered;
import com.regivolley.api.domain.exception.AssociationModifiedConcurrentlyException;
import com.regivolley.api.domain.exception.ConsentRequiredException;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.exception.ShortNameAlreadyTakenException;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.EmailAddress;
import com.regivolley.api.domain.model.valueobject.MemberRole;
import com.regivolley.api.domain.model.valueobject.MemberStatus;
import com.regivolley.api.domain.model.valueobject.ShortName;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.function.Executable;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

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
class RegisterAssociationServiceTest {

    @Mock
    private LanguagePreferenceStore languages;
    @Mock
    private AssociationRepository associations;
    @Mock
    private MemberRepository members;
    @Mock
    private AccountProvisioner provisioner;
    @Mock
    private AttemptThrottle throttle;

    private final DirectTransactions transactions = new DirectTransactions();

    private RegisterAssociationUseCase useCase;

    @BeforeEach
    void setUp() {
        useCase = new RegisterAssociationService(associations, members, transactions, provisioner, throttle, languages, Data.CLOCK);
        lenient().when(associations.save(any(Association.class))).thenAnswer(returnsFirstArg());
        lenient().when(members.save(any(Member.class))).thenAnswer(returnsFirstArg());
    }

    private RegisterAssociationCommand command(String shortName, boolean consent) {
        return new RegisterAssociationCommand("Volley Club", shortName, "123456789", "Lisbon", "info@volley.example",
                List.of("Beginner", "Intermediate", "Advanced"), "Ana Silva", "ana@example.com", "912345678",
                consent, "2026-01", Language.EN);
    }

    @Test
    void registersTheAssociationAndMakesTheFounderAnActiveAdministratorAtTheEntryLevel() {
        // Arrange
        RegisterAssociationCommand command = command("volley-club", true);

        // Act
        AssociationRegistered registered = useCase.execute(command);

        // Assert
        ArgumentCaptor<Association> savedAssociation = ArgumentCaptor.forClass(Association.class);
        ArgumentCaptor<Member> savedFounder = ArgumentCaptor.forClass(Member.class);
        var order = inOrder(associations, members);
        order.verify(associations).save(savedAssociation.capture());
        order.verify(members).save(savedFounder.capture());
        Association association = savedAssociation.getValue();
        Member founder = savedFounder.getValue();
        assertThat(registered.associationId()).isEqualTo(association.id());
        assertThat(registered.founderId()).isEqualTo(founder.id());
        assertThat(association.shortName()).isEqualTo(ShortName.of("volley-club"));
        assertThat(association.levels()).extracting(level -> level.name()).containsExactly("Beginner", "Intermediate", "Advanced");
        assertThat(founder.associationId()).isEqualTo(association.id());
        assertThat(founder.status()).isEqualTo(MemberStatus.ACTIVE);
        assertThat(founder.roles()).containsExactlyInAnyOrder(MemberRole.ADMIN, MemberRole.MEMBER);
        assertThat(founder.levelId()).isEqualTo(association.entryLevelId());
        assertThat(founder.consent().orElseThrow().givenAt()).isEqualTo(Data.NOW);
        assertThat(founder.consent().orElseThrow().policyVersion()).isEqualTo("2026-01");
        assertThat(founder.joinedAt()).isEqualTo(Data.NOW);
        assertThat(transactions.opened()).isEqualTo(1);
    }

    @Test
    void countsTheRegistrationAgainstTheFoundersEmailOnceTheInputIsKnownToBeValid() {
        // Arrange
        RegisterAssociationCommand command = command("volley-club", true);

        // Act
        useCase.execute(command);

        // Assert
        var order = inOrder(throttle, associations);
        order.verify(throttle).checkRegistration("ana@example.com");
        order.verify(associations).existsByShortName(ShortName.of("volley-club"));
    }

    @Test
    void anEmailThatRegisteredTooOftenIsRefusedBeforeAnythingIsLookedUpOrStored() {
        // Arrange
        doThrow(new RateLimitExceededException(java.time.Duration.ofHours(1))).when(throttle).checkRegistration("ana@example.com");
        Executable act = () -> useCase.execute(command("volley-club", true));

        // Act
        assertThrows(RateLimitExceededException.class, act);

        // Assert
        verifyNoInteractions(associations, members, provisioner);
        assertThat(transactions.opened()).isZero();
    }

    @Test
    void anAttemptTheInputAloneRefusesDoesNotSpendTheEmailsBudget() {
        // Arrange
        Executable act = () -> useCase.execute(command("Not Valid!", true));

        // Act
        assertThrows(InvalidFieldException.class, act);

        // Assert
        verifyNoInteractions(throttle);
    }

    @Test
    void aTakenShortNameIsRejectedAndNothingIsStored() {
        // Arrange
        when(associations.existsByShortName(ShortName.of("volley-club"))).thenReturn(true);
        Executable act = () -> useCase.execute(command("volley-club", true));

        // Act
        ShortNameAlreadyTakenException ex = assertThrows(ShortNameAlreadyTakenException.class, act);

        // Assert
        assertThat(ex.shortName()).isEqualTo(ShortName.of("volley-club"));
        verify(associations, never()).save(any(Association.class));
        verifyNoInteractions(members);
    }

    @Test
    void aShortNameTakenByARaceIsStillRejectedByTheDatabaseConstraint() {
        // Arrange
        when(associations.save(any(Association.class))).thenThrow(new ShortNameAlreadyTakenException(ShortName.of("volley-club")));
        Executable act = () -> useCase.execute(command("volley-club", true));

        // Act
        assertThrows(ShortNameAlreadyTakenException.class, act);

        // Assert
        verifyNoInteractions(members);
        assertThat(transactions.opened()).isEqualTo(1);
    }

    @Test
    void theConsentIsMandatoryAndNothingIsStoredWithoutIt() {
        // Arrange
        Executable act = () -> useCase.execute(command("volley-club", false));

        // Act
        assertThrows(ConsentRequiredException.class, act);

        // Assert
        verify(associations, never()).save(any(Association.class));
        verifyNoInteractions(members);
    }

    @Test
    void invalidFounderContactDataIsRejectedBeforeAnythingIsStored() {
        // Arrange
        RegisterAssociationCommand noEmail = new RegisterAssociationCommand("Volley Club", "volley-club", null, "Lisbon",
                "info@volley.example", List.of("Beginner"), "Ana", "not-an-email", "912345678", true, "2026-01", Language.EN);
        Executable act = () -> useCase.execute(noEmail);

        // Act
        assertThrows(InvalidFieldException.class, act);

        // Assert
        verify(associations, never()).save(any(Association.class));
        verifyNoInteractions(members);
    }

    @Test
    void anInvalidShortNameIsRejected() {
        // Arrange
        Executable act = () -> useCase.execute(command("Not Valid!", true));

        // Act
        assertThrows(InvalidFieldException.class, act);

        // Assert
        verify(associations, never()).save(any(Association.class));
    }

    @Test
    void retriesInANewTransactionOnAConflict() {
        // Arrange
        when(associations.save(any(Association.class)))
                .thenThrow(new AssociationModifiedConcurrentlyException(com.regivolley.api.domain.model.valueobject.AssociationId.generate()))
                .thenAnswer(returnsFirstArg());

        // Act
        AssociationRegistered registered = useCase.execute(command("volley-club", true));

        // Assert
        assertThat(registered.associationId()).isNotNull();
        assertThat(transactions.opened()).isEqualTo(2);
    }

    @Test
    void provisionsTheFoundersCredentialsAfterTheCommit() {
        // Arrange
        RegisterAssociationCommand command = command("volley-club", true);

        // Act
        AssociationRegistered registered = useCase.execute(command);

        // Assert
        verify(provisioner).provision(registered.associationId(), registered.founderId(), EmailAddress.of("ana@example.com"));
    }

    @Test
    void aFailingProvisionerNeverUndoesTheRegistration() {
        // Arrange
        doThrow(new IllegalStateException("db down")).when(provisioner).provision(any(), any(), any());

        // Act
        AssociationRegistered registered = useCase.execute(command("volley-club", true));

        // Assert
        assertThat(registered.founderId()).isNotNull();
        verify(members).save(any(Member.class));
    }

    @Test
    void nothingIsProvisionedWhenTheRegistrationFails() {
        // Arrange
        when(associations.existsByShortName(ShortName.of("volley-club"))).thenReturn(true);
        Executable act = () -> useCase.execute(command("volley-club", true));

        // Act
        assertThrows(ShortNameAlreadyTakenException.class, act);

        // Assert
        verifyNoInteractions(provisioner);
    }

    @Test
    void everyInputRefusalComesBeforeTheShortNameIsLookedUp() {
        // Arrange - a taken short name must not mask (or be masked by) an invalid input: the input is judged first, from the input alone
        lenient().when(associations.existsByShortName(ShortName.of("volley-club"))).thenReturn(true);
        Executable noConsent = () -> useCase.execute(command("volley-club", false));

        // Act
        assertThrows(ConsentRequiredException.class, noConsent);

        // Assert
        verify(associations, never()).existsByShortName(any(ShortName.class));
        verifyNoInteractions(members, provisioner);
    }

    @Test
    void theFoundersLanguageIsRememberedForTheirActivationMail() {
        // Arrange
        RegisterAssociationCommand command = new RegisterAssociationCommand("Volley Club", "volley-club", "123456789", "Lisbon",
                "info@volley.example", List.of("Beginner"), "Ana Silva", "ana@example.com", "912345678", true, "2026-01", Language.PT);

        // Act
        AssociationRegistered registered = useCase.execute(command);

        // Assert
        verify(languages).rememberForMember(any(), eq(registered.founderId()), eq(Language.PT));
    }
}
