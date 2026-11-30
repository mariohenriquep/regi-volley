package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.Actor;
import com.regivolley.api.application.command.MyProfileQuery;
import com.regivolley.api.application.command.UpdateMyProfileCommand;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.exception.MemberNotFoundException;
import com.regivolley.api.domain.factory.AssociationFactory;
import com.regivolley.api.domain.factory.MemberFactory;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.ContactDetails;
import com.regivolley.api.domain.model.valueobject.EmailAddress;
import com.regivolley.api.domain.model.valueobject.GdprConsent;
import com.regivolley.api.domain.model.valueobject.MemberId;
import com.regivolley.api.domain.model.valueobject.MemberRole;
import com.regivolley.api.domain.model.valueobject.PhoneNumber;
import com.regivolley.api.domain.repository.MemberRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.function.Executable;
import org.mockito.ArgumentCaptor;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.function.Supplier;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** A member reads and corrects their own contact details, and only their own. */
class MyProfileServicesTest {

    private static final Instant NOW = Instant.parse("2026-11-30T10:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    private final Association association = AssociationFactory.create("Club", "club", null, "Lisbon", "a@b.co", List.of("Beginner"));
    private final Member member = MemberFactory.create(association,
            ContactDetails.of("Ana Silva", EmailAddress.of("ana@example.com"), PhoneNumber.of("912345678")),
            new GdprConsent(NOW, "2026-10"), Set.of(MemberRole.MEMBER), CLOCK);
    private final Actor actor = new Actor(association.id(), member.id());

    private final MemberRepository members = mock(MemberRepository.class);
    private final TransactionRunner transactions = new TransactionRunner() {
        @Override
        public <T> T inNewTransaction(Supplier<T> work) {
            return work.get();
        }
    };
    private final GetMyProfileService get = new GetMyProfileService(members);
    private final UpdateMyProfileService update = new UpdateMyProfileService(members, transactions);

    @Test
    void readsTheCallersOwnMember() {
        // Arrange
        when(members.findById(association.id(), member.id())).thenReturn(Optional.of(member));

        // Act
        Member found = get.execute(new MyProfileQuery(actor));

        // Assert
        assertThat(found).isSameAs(member);
    }

    @Test
    void aMemberThatIsGoneIsNotFound() {
        // Arrange
        Actor gone = new Actor(association.id(), MemberId.generate());
        when(members.findById(any(), any())).thenReturn(Optional.empty());
        Executable act = () -> get.execute(new MyProfileQuery(gone));

        // Act
        MemberNotFoundException ex = assertThrows(MemberNotFoundException.class, act);

        // Assert
        assertThat(ex.getMessage()).contains("not found");
    }

    @Test
    void savesTheNewNameAndPhoneAndKeepsTheEmail() {
        // Arrange
        when(members.findById(association.id(), member.id())).thenReturn(Optional.of(member));
        when(members.save(any())).thenAnswer(call -> call.getArgument(0));
        ArgumentCaptor<Member> saved = ArgumentCaptor.forClass(Member.class);

        // Act
        Member changed = update.execute(new UpdateMyProfileCommand(actor, "Ana Maria Silva", "93 456 7890"));

        // Assert
        verify(members).save(saved.capture());
        assertThat(saved.getValue().name()).isEqualTo("Ana Maria Silva");
        assertThat(saved.getValue().phone()).contains(new PhoneNumber("934567890"));
        assertThat(saved.getValue().email()).isEqualTo(member.email());
        assertThat(changed).isSameAs(saved.getValue());
    }

    @Test
    void anInvalidPhoneIsAFieldErrorAndNothingIsSaved() {
        // Arrange
        Executable act = () -> update.execute(new UpdateMyProfileCommand(actor, "Ana", "12"));

        // Act
        InvalidFieldException ex = assertThrows(InvalidFieldException.class, act);

        // Assert
        assertThat(ex.field()).isEqualTo("phone");
        verify(members, never()).save(any());
    }

    @Test
    void theCommandNeverPrintsTheDetails() {
        // Arrange
        UpdateMyProfileCommand command = new UpdateMyProfileCommand(actor, "Ana Maria Silva", "934567890");

        // Act
        String printed = command.toString();

        // Assert
        assertThat(printed).doesNotContain("Ana").doesNotContain("934567890");
    }
}
