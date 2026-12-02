package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.GetSessionDetailsQuery;
import com.regivolley.api.application.result.SessionAttendee;
import com.regivolley.api.application.result.SessionDetails;
import com.regivolley.api.application.result.SessionNoteDetails;
import com.regivolley.api.domain.exception.NotAllowedException;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Booking;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.model.entity.SessionNote;
import com.regivolley.api.domain.model.entity.TrainingGroup;
import com.regivolley.api.domain.model.entity.Venue;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.LevelId;
import com.regivolley.api.domain.model.valueobject.MemberId;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import com.regivolley.api.domain.repository.SessionNoteRepository;
import com.regivolley.api.domain.repository.SessionRepository;
import com.regivolley.api.domain.repository.TrainingGroupRepository;
import com.regivolley.api.domain.repository.VenueRepository;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Issue #124 (extends US-13). A member opens one session of their association and sees who coaches it, who holds a seat, how many
 * wait and the note its staff left. Who may open it: the session's staff and every coach or administrator, a member who has (or had)
 * a booking in it, and a member whose level the group accepts (RN-21) - the members who would find it in their week. Anyone else,
 * and a deactivated member, is refused; another association's session is not found.
 *
 * <p>Privacy: the seat holders are named with {@link ShortNames} ("Ana S."), in booking order, with no id, no contact and no
 * attendance mark; the waitlist is a count. The coach and the note's author are staff and appear by their display name. The members
 * are read in one batch. Read only, so no transaction of its own.
 */
@Service
public class GetSessionDetailsService implements GetSessionDetailsUseCase {

    /** Shown when a member cannot be loaded (the coach, a seat holder, a note's author). */
    static final String UNKNOWN_MEMBER = "Unknown member";

    private final SessionRepository sessions;
    private final SessionNoteRepository notes;
    private final MemberRepository members;
    private final AssociationRepository associations;
    private final TrainingGroupRepository groups;
    private final VenueRepository venues;

    public GetSessionDetailsService(SessionRepository sessions, SessionNoteRepository notes, MemberRepository members,
                                    AssociationRepository associations, TrainingGroupRepository groups, VenueRepository venues) {
        this.sessions = sessions;
        this.notes = notes;
        this.members = members;
        this.associations = associations;
        this.groups = groups;
        this.venues = venues;
    }

    @Override
    public SessionDetails execute(GetSessionDetailsQuery query) {
        AssociationId associationId = query.actor().associationId();
        Member actor = Lookups.member(members, associationId, query.actor().memberId());
        Session session = Lookups.session(sessions, associationId, query.sessionId());
        Optional<TrainingGroup> group = groups.findById(associationId, session.trainingGroupId());
        if (!maySee(actor, session, group, associationId)) {
            throw new NotAllowedException("see this session");
        }

        Optional<SessionNote> note = notes.findBySession(associationId, session.id());
        List<Booking> seats = session.seatHolders();
        Map<MemberId, Member> people = load(associationId, session, seats, note);
        Optional<Booking> mine = session.liveBookingOf(actor.id());
        Optional<String> venueName = group.map(TrainingGroup::venueId)
                .flatMap(venueId -> venues.findById(associationId, venueId)).map(Venue::name);

        return new SessionDetails(session.id(), group.map(TrainingGroup::name), venueName, session.startsAt(), session.endsAt(),
                session.status(), session.cancellationReason(), session.capacity(), seats.size(), session.waitlist().size(),
                nameOf(people, session.coachId()),
                seats.stream().map(booking -> attendee(booking, people, actor.id())).toList(),
                mine.map(Booking::status), mine.map(Booking::id),
                note.map(n -> new SessionNoteDetails(n.text(), nameOf(people, n.authorId()), n.updatedAt())),
                Permissions.isStaffOf(actor, session));
    }

    private boolean maySee(Member actor, Session session, Optional<TrainingGroup> group, AssociationId associationId) {
        if (!actor.isActive()) {
            return false;
        }
        if (Permissions.isAdminOrCoach(actor) || session.bookings().stream().anyMatch(b -> b.memberId().equals(actor.id()))) {
            return true;
        }
        if (group.isEmpty()) {
            return false;
        }
        Association association = Lookups.association(associations, associationId);
        Set<LevelId> accepted = group.get().acceptedLevels();
        return association.hasAllLevels(accepted) && association.hasAllLevels(Set.of(actor.levelId()))
                && association.rankOf(actor.levelId()).canBookGroupAccepting(association.ranksOf(accepted));
    }

    private Map<MemberId, Member> load(AssociationId associationId, Session session, List<Booking> seats, Optional<SessionNote> note) {
        Set<MemberId> ids = new HashSet<>();
        ids.add(session.coachId());
        seats.forEach(booking -> ids.add(booking.memberId()));
        note.ifPresent(n -> ids.add(n.authorId()));
        return members.findByIds(associationId, ids).stream().collect(Collectors.toMap(Member::id, Function.identity()));
    }

    private static String nameOf(Map<MemberId, Member> people, MemberId id) {
        Member person = people.get(id);
        return person == null ? UNKNOWN_MEMBER : person.name();
    }

    private static SessionAttendee attendee(Booking booking, Map<MemberId, Member> people, MemberId caller) {
        Member person = people.get(booking.memberId());
        return new SessionAttendee(person == null ? UNKNOWN_MEMBER : ShortNames.of(person.name()), booking.memberId().equals(caller));
    }
}
