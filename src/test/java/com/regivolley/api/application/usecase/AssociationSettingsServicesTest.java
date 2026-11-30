package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.GetAssociationSettingsQuery;
import com.regivolley.api.application.command.UpdateAssociationSettingsCommand;
import com.regivolley.api.domain.exception.AssociationModifiedConcurrentlyException;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.exception.MemberNotFoundException;
import com.regivolley.api.domain.exception.NotAllowedException;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.BookingPolicy;
import com.regivolley.api.domain.model.valueobject.EmailAddress;
import com.regivolley.api.domain.model.valueobject.NoShowPolicy;
import com.regivolley.api.domain.model.valueobject.SessionGenerationPolicy;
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
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** US-01, RN-01, RN-03, RN-10, RN-11: an administrator reads and changes the association's details and rules. */
@ExtendWith(MockitoExtension.class)
class AssociationSettingsServicesTest {

    @Mock
    private AssociationRepository associations;
    @Mock
    private MemberRepository members;

    private final DirectTransactions transactions = new DirectTransactions();

    private Association association;
    private Member admin;
    private Member coach;
    private GetAssociationSettingsUseCase get;
    private UpdateAssociationSettingsUseCase update;

    @BeforeEach
    void setUp() {
        association = Data.association();
        admin = Data.admin(association);
        coach = Data.coach(association);
        get = new GetAssociationSettingsService(members, associations);
        update = new UpdateAssociationSettingsService(associations, members, transactions);
        lenient().when(members.findById(association.id(), admin.id())).thenReturn(Optional.of(admin));
        lenient().when(members.findById(association.id(), coach.id())).thenReturn(Optional.of(coach));
        lenient().when(associations.findById(association.id())).thenReturn(Optional.of(association));
        lenient().when(associations.save(any(Association.class))).thenAnswer(returnsFirstArg());
    }

    private UpdateAssociationSettingsCommand command(Member actor, int windowDays) {
        return new UpdateAssociationSettingsCommand(Data.actor(actor), "Lisbon Spikers", null, "Lisboa", "info@spikers.example",
                windowDays, 12, 4, 6);
    }

    @Test
    void anAdministratorReadsTheirOwnAssociation() {
        // Arrange
        GetAssociationSettingsQuery query = new GetAssociationSettingsQuery(Data.actor(admin));

        // Act
        Association read = get.execute(query);

        // Assert
        assertThat(read).isSameAs(association);
    }

    @Test
    void anAdministratorChangesTheDetailsAndEveryRuleInOneSave() {
        // Arrange
        UpdateAssociationSettingsCommand command = command(admin, 10);

        // Act
        Association changed = update.execute(command);

        // Assert
        assertThat(changed.name()).isEqualTo("Lisbon Spikers");
        assertThat(changed.locality()).isEqualTo("Lisboa");
        assertThat(changed.contactEmail()).isEqualTo(EmailAddress.of("info@spikers.example"));
        assertThat(changed.nif()).isEmpty();
        assertThat(changed.shortName()).isEqualTo(association.shortName());
        assertThat(changed.bookingPolicy()).isEqualTo(new BookingPolicy(10, 12));
        assertThat(changed.noShowPolicy()).isEqualTo(new NoShowPolicy(4));
        assertThat(changed.sessionGenerationPolicy()).isEqualTo(new SessionGenerationPolicy(6));
        verify(associations).save(changed);
        assertThat(transactions.opened()).isEqualTo(1);
    }

    @Test
    void onlyAnAdministratorMayReadOrChangeTheSettings() {
        // Arrange
        Executable read = () -> get.execute(new GetAssociationSettingsQuery(Data.actor(coach)));
        Executable change = () -> update.execute(command(coach, 10));

        // Act
        assertThrows(NotAllowedException.class, read);
        assertThrows(NotAllowedException.class, change);

        // Assert
        verify(associations, never()).save(any(Association.class));
    }

    @Test
    void anAdministratorOfAnotherAssociationIsNotFoundHere() {
        // Arrange
        Association other = Data.association();
        Member foreignAdmin = Data.admin(other);
        Executable act = () -> update.execute(command(foreignAdmin, 10));

        // Act
        assertThrows(MemberNotFoundException.class, act);

        // Assert
        verify(associations, never()).save(any(Association.class));
    }

    @Test
    void aRuleOutOfRangeIsRefusedWithItsFieldAndNothingIsSaved() {
        // Arrange
        Executable act = () -> update.execute(command(admin, 61));

        // Act
        InvalidFieldException ex = assertThrows(InvalidFieldException.class, act);

        // Assert
        assertThat(ex.field()).isEqualTo("booking window days");
        verify(associations, never()).save(any(Association.class));
    }

    @Test
    void retriesInANewTransactionWhenAnotherEditWonTheRace() {
        // Arrange
        when(associations.save(any(Association.class)))
                .thenThrow(new AssociationModifiedConcurrentlyException(association.id()))
                .thenAnswer(returnsFirstArg());

        // Act
        Association changed = update.execute(command(admin, 14));

        // Assert
        assertThat(changed.bookingPolicy().bookingWindowDays()).isEqualTo(14);
        assertThat(transactions.opened()).isEqualTo(2);
    }
}
