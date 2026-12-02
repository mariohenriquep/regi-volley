package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.GetSessionDetailsQuery;
import com.regivolley.api.application.command.RemoveSessionNoteCommand;
import com.regivolley.api.application.command.WriteSessionNoteCommand;
import com.regivolley.api.application.result.SessionAttendee;
import com.regivolley.api.application.result.SessionDetails;
import com.regivolley.api.application.result.SessionNoteDetails;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.exception.NotAllowedException;
import com.regivolley.api.domain.exception.SessionNotFoundException;
import com.regivolley.api.domain.factory.SessionNoteFactory;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.model.entity.SessionNote;
import com.regivolley.api.domain.model.entity.TrainingGroup;
import com.regivolley.api.domain.model.entity.Venue;
import com.regivolley.api.domain.model.valueobject.BookingStatus;
import com.regivolley.api.domain.model.valueobject.SessionId;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import com.regivolley.api.domain.repository.SessionNoteRepository;
import com.regivolley.api.domain.repository.SessionRepository;
import com.regivolley.api.domain.repository.TrainingGroupRepository;
import com.regivolley.api.domain.repository.VenueRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Issue #124: a member opens a session (who coaches, who comes, the note) and its staff write the note. */
@ExtendWith(MockitoExtension.class)
class SessionDetailsServicesTest {

    @Mock
    private SessionRepository sessions;
    @Mock
    private SessionNoteRepository notes;
    @Mock
    private MemberRepository members;
    @Mock
    private AssociationRepository associations;
    @Mock
    private TrainingGroupRepository groups;
    @Mock
    private VenueRepository venues;

    private Association association;
    private Member coach;
    private Venue hall;
    private TrainingGroup group;
    private Session session;

    @BeforeEach
    void setUp() {
        association = Data.association();
        coach = Data.coach(association);
        hall = Data.venue(association, "Pavilhao Central");
        group = Data.groupAt(association, coach, hall, "Intermediate");
        session = Data.session(group, 2);
        knows(coach);
        lenient().when(associations.findById(association.id())).thenReturn(Optional.of(association));
        lenient().when(groups.findById(association.id(), group.id())).thenReturn(Optional.of(group));
        lenient().when(venues.findById(association.id(), hall.id())).thenReturn(Optional.of(hall));
        lenient().when(notes.findBySession(any(), any())).thenReturn(Optional.empty());
    }

    private void knows(Member person) {
        lenient().when(members.findById(association.id(), person.id())).thenReturn(Optional.of(person));
    }

    private void stored(Session value) {
        session = value;
        lenient().when(sessions.findById(association.id(), value.id())).thenReturn(Optional.of(value));
    }

    private void loadsMembers(Member... people) {
        lenient().when(members.findByIds(any(), any())).thenReturn(List.of(people));
    }

    private Member intermediate() {
        Member member = Data.atLevel(Data.member(association), association, "Intermediate");
        knows(member);
        return member;
    }

    @Nested
    class Details {

        private GetSessionDetailsUseCase useCase;

        @BeforeEach
        void setUp() {
            useCase = new GetSessionDetailsService(sessions, notes, members, associations, groups, venues);
        }

        private SessionDetails open(Member actor) {
            return useCase.execute(new GetSessionDetailsQuery(Data.actor(actor), session.id()));
        }

        @Test
        void aMemberWhoCouldBookSeesTheCoachTheSeatHoldersByShortNameAndOnlyTheWaitlistSize() {
            // Arrange
            Member ana = intermediate();
            Member bruno = intermediate();
            Member carla = intermediate();
            Member viewer = intermediate();
            Session booked = Data.booked(session, ana, Data.NOW.minus(Duration.ofHours(3)));
            booked = Data.booked(booked, bruno, Data.NOW.minus(Duration.ofHours(2)));
            booked = Data.booked(booked, carla, Data.NOW.minus(Duration.ofHours(1)));
            stored(booked);
            loadsMembers(coach, ana, bruno);

            // Act
            SessionDetails details = open(viewer);

            // Assert
            assertThat(details.sessionId()).isEqualTo(session.id());
            assertThat(details.groupName()).contains("Group");
            assertThat(details.venueName()).contains("Pavilhao Central");
            assertThat(details.coachName()).isEqualTo(coach.name());
            assertThat(details.capacity()).isEqualTo(2);
            assertThat(details.seatsTaken()).isEqualTo(2);
            assertThat(details.waitlistSize()).isEqualTo(1);
            assertThat(details.attendees()).extracting(SessionAttendee::name)
                    .containsExactly(ShortNames.of(ana.name()), ShortNames.of(bruno.name()));
            assertThat(details.attendees()).extracting(SessionAttendee::you).containsOnly(false);
            assertThat(details.myBookingStatus()).isEmpty();
            assertThat(details.note()).isEmpty();
            assertThat(details.canEditNote()).isFalse();
        }

        @Test
        void aBookedMemberSeesTheirOwnBookingAndThemselvesMarkedAsYou() {
            // Arrange
            Member ana = intermediate();
            stored(Data.booked(session, ana));
            loadsMembers(coach, ana);

            // Act
            SessionDetails details = open(ana);

            // Assert
            assertThat(details.myBookingStatus()).contains(BookingStatus.CONFIRMED);
            assertThat(details.myBookingId()).contains(Data.bookingOf(session, ana).id());
            assertThat(details.attendees()).singleElement().extracting(SessionAttendee::you).isEqualTo(true);
        }

        @Test
        void carriesTheNoteWithItsAuthorsName() {
            // Arrange
            stored(session);
            SessionNote note = SessionNoteFactory.write(session, "Bring the white shirt", coach.id(), Data.CLOCK);
            when(notes.findBySession(association.id(), session.id())).thenReturn(Optional.of(note));
            loadsMembers(coach);

            // Act
            SessionDetails details = open(intermediate());

            // Assert
            assertThat(details.note()).contains(new SessionNoteDetails("Bring the white shirt", coach.name(), Data.NOW));
        }

        @Test
        void theCoachOfTheSessionAndAnAdministratorMayEditTheNote() {
            // Arrange
            stored(session);
            loadsMembers(coach);
            Member admin = Data.admin(association);
            knows(admin);

            // Act
            SessionDetails byCoach = open(coach);
            SessionDetails byAdmin = open(admin);

            // Assert
            assertThat(byCoach.canEditNote()).isTrue();
            assertThat(byAdmin.canEditNote()).isTrue();
        }

        @Test
        void anotherCoachMaySeeButNotEdit() {
            // Arrange
            stored(session);
            loadsMembers(coach);
            Member otherCoach = Data.coach(association);
            knows(otherCoach);

            // Act
            SessionDetails details = open(otherCoach);

            // Assert
            assertThat(details.canEditNote()).isFalse();
        }

        @Test
        void aMemberWhoseLevelTheGroupDoesNotAcceptIsRefused() {
            // Arrange
            stored(session);
            Member beginner = Data.member(association);
            knows(beginner);

            // Act / Assert
            assertThrows(NotAllowedException.class, () -> open(beginner));
        }

        @Test
        void aMemberWhoBookedStillSeesItAfterTheirLevelChanged() {
            // Arrange
            Member ana = intermediate();
            Session booked = Data.booked(session, ana);
            Member demoted = Data.atLevel(ana, association, "Beginner");
            knows(demoted);
            stored(booked);
            loadsMembers(coach, demoted);

            // Act
            SessionDetails details = open(demoted);

            // Assert
            assertThat(details.myBookingStatus()).contains(BookingStatus.CONFIRMED);
        }

        @Test
        void aDeactivatedMemberIsRefused() {
            // Arrange
            stored(session);
            Member gone = intermediate().deactivate();
            knows(gone);

            // Act / Assert
            assertThrows(NotAllowedException.class, () -> open(gone));
        }

        @Test
        void aSessionOfAnotherAssociationIsNotFound() {
            // Arrange
            Member viewer = intermediate();
            when(sessions.findById(association.id(), session.id())).thenReturn(Optional.empty());

            // Act / Assert
            assertThrows(SessionNotFoundException.class, () -> open(viewer));
        }

        @Test
        void aMissingGroupOrVenueLeavesTheNamesOutAndOnlyStaffMaySee() {
            // Arrange
            stored(session);
            when(groups.findById(association.id(), group.id())).thenReturn(Optional.empty());
            loadsMembers();

            // Act
            SessionDetails details = open(coach);

            // Assert
            assertThat(details.groupName()).isEmpty();
            assertThat(details.venueName()).isEmpty();
            assertThat(details.coachName()).isEqualTo(GetSessionDetailsService.UNKNOWN_MEMBER);
            assertThrows(NotAllowedException.class, () -> open(intermediate()));
        }
    }

    @Nested
    class WriteNote {

        private WriteSessionNoteUseCase useCase;

        @BeforeEach
        void setUp() {
            useCase = new WriteSessionNoteService(sessions, notes, members, new DirectTransactions(), Data.CLOCK);
            stored(session);
            lenient().when(notes.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        }

        private SessionNoteDetails write(Member actor, String text) {
            return useCase.execute(new WriteSessionNoteCommand(Data.actor(actor), session.id(), text));
        }

        @Test
        void theCoachWritesTheFirstNoteTrimmed() {
            // Arrange
            ArgumentCaptor<SessionNote> saved = ArgumentCaptor.forClass(SessionNote.class);

            // Act
            SessionNoteDetails written = write(coach, "  Bring the white shirt  ");

            // Assert
            verify(notes).save(saved.capture());
            assertThat(saved.getValue().sessionId()).isEqualTo(session.id());
            assertThat(saved.getValue().associationId()).isEqualTo(association.id());
            assertThat(saved.getValue().authorId()).isEqualTo(coach.id());
            assertThat(saved.getValue().version()).isZero();
            assertThat(written).isEqualTo(new SessionNoteDetails("Bring the white shirt", coach.name(), Data.NOW));
        }

        @Test
        void anAdministratorRewritesTheExistingNoteKeepingItsVersion() {
            // Arrange
            Member admin = Data.admin(association);
            knows(admin);
            SessionNote existing = SessionNoteFactory.reconstitute(session.id(), association.id(), "Old", coach.id(),
                    Data.NOW.minus(Duration.ofDays(1)), 3);
            when(notes.findBySession(association.id(), session.id())).thenReturn(Optional.of(existing));
            ArgumentCaptor<SessionNote> saved = ArgumentCaptor.forClass(SessionNote.class);

            // Act
            write(admin, "New");

            // Assert
            verify(notes).save(saved.capture());
            assertThat(saved.getValue().text()).isEqualTo("New");
            assertThat(saved.getValue().authorId()).isEqualTo(admin.id());
            assertThat(saved.getValue().updatedAt()).isEqualTo(Data.NOW);
            assertThat(saved.getValue().version()).isEqualTo(3);
        }

        @Test
        void aMemberIsRefusedAndNothingIsSaved() {
            // Arrange
            Member ana = intermediate();

            // Act / Assert
            assertThrows(NotAllowedException.class, () -> write(ana, "Hi"));
            verify(notes, never()).save(any());
        }

        @Test
        void aCoachOfAnotherGroupIsRefused() {
            // Arrange
            Member otherCoach = Data.coach(association);
            knows(otherCoach);

            // Act / Assert
            assertThrows(NotAllowedException.class, () -> write(otherCoach, "Hi"));
        }

        @Test
        void aBlankNoteIsRefusedOnItsField() {
            // Act
            InvalidFieldException refused = assertThrows(InvalidFieldException.class, () -> write(coach, "   "));

            // Assert
            assertThat(refused.field()).isEqualTo("note");
            verify(notes, never()).save(any());
        }

        @Test
        void aSessionOfAnotherAssociationIsNotFound() {
            // Arrange
            SessionId elsewhere = SessionId.generate();

            // Act / Assert
            assertThrows(SessionNotFoundException.class,
                    () -> useCase.execute(new WriteSessionNoteCommand(Data.actor(coach), elsewhere, "Hi")));
        }
    }

    @Nested
    class RemoveNote {

        private RemoveSessionNoteUseCase useCase;

        @BeforeEach
        void setUp() {
            useCase = new RemoveSessionNoteService(sessions, notes, members, new DirectTransactions());
            stored(session);
        }

        @Test
        void theCoachRemovesTheNote() {
            // Act
            useCase.execute(new RemoveSessionNoteCommand(Data.actor(coach), session.id()));

            // Assert
            verify(notes).deleteBySession(association.id(), session.id());
        }

        @Test
        void aMemberIsRefusedAndNothingIsRemoved() {
            // Arrange
            Member ana = intermediate();

            // Act / Assert
            assertThrows(NotAllowedException.class,
                    () -> useCase.execute(new RemoveSessionNoteCommand(Data.actor(ana), session.id())));
            verify(notes, never()).deleteBySession(any(), any());
        }
    }
}
