package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.RescheduleSessionCommand;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.domain.model.entity.Booking;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.model.valueobject.BookingStatus;
import com.regivolley.api.domain.model.valueobject.ScheduledOccurrence;
import com.regivolley.api.domain.port.Notifier;
import com.regivolley.api.domain.repository.MemberRepository;
import com.regivolley.api.domain.repository.SessionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.function.Consumer;

/**
 * The coach of the session or an administrator moves one session to another time (a one-off change: the hall is taken that night,
 * the coach is away). The session keeps its seats, waitlist and bookings; only a SCHEDULED session that has not started moves, to a
 * time still ahead that clashes with no other session of the group ({@link Session#requireFreeTimeAmong}). Everyone holding a seat or
 * a waitlist place is told after the commit. The regular occurrence it stands for is unchanged, so generation never makes it again.
 *
 * <p>Members' other bookings are not re-checked against the new time (RN-07 is checked when booking): a member who can no longer
 * come cancels as usual, within the same free-cancellation rules.
 */
@Service
public class RescheduleSessionService implements RescheduleSessionUseCase {

    private static final Logger LOG = LoggerFactory.getLogger(RescheduleSessionService.class);

    private final SessionRepository sessions;
    private final MemberRepository members;
    private final Notifier notifier;
    private final UnitOfWork unitOfWork;
    private final Clock clock;

    public RescheduleSessionService(SessionRepository sessions, MemberRepository members, TransactionRunner transactions, Notifier notifier,
                                    Clock clock) {
        this.sessions = sessions;
        this.members = members;
        this.notifier = notifier;
        this.unitOfWork = new UnitOfWork(transactions);
        this.clock = clock;
    }

    @Override
    public Session execute(RescheduleSessionCommand command) {
        ScheduledOccurrence time = SessionTimes.on(command.date(), command.startTime(), command.durationMinutes());
        Session moved = unitOfWork.retryingAndNotify(() -> attempt(command, time), notifier);
        // Audit line (threat model M5), by id only.
        LOG.info("Session rescheduled: associationId={} sessionId={} startsAt={} rescheduledBy={}", moved.associationId(), moved.id(),
                moved.startsAt(), command.actor().memberId());
        return moved;
    }

    private Outcome<Session> attempt(RescheduleSessionCommand command, ScheduledOccurrence time) {
        var associationId = command.actor().associationId();
        Member actor = Lookups.member(members, associationId, command.actor().memberId());
        Session session = Lookups.session(sessions, associationId, command.sessionId());
        Permissions.requireStaffOf(actor, session, "reschedule this session");
        if (session.startsAt().equals(time.startsAt()) && session.endsAt().equals(time.endsAt())) {
            return Outcome.silent(session);
        }

        Instant previousStart = session.startsAt();
        Session moved = session.reschedule(time.startsAt(), time.endsAt(), clock);
        moved.requireFreeTimeAmong(sessions.findByTrainingGroupStartingBetween(associationId, session.trainingGroupId(),
                time.startsAt().minus(SessionTimes.LONGEST), time.endsAt()));
        Session stored = sessions.save(moved);

        List<Consumer<Notifier>> notifications = stored.bookings().stream()
                .filter(booking -> booking.status() == BookingStatus.CONFIRMED || booking.status() == BookingStatus.WAITLISTED)
                .map(Booking::memberId)
                .<Consumer<Notifier>>map(memberId -> n -> n.sessionRescheduled(associationId, stored.id(), memberId, previousStart))
                .toList();
        return Outcome.of(stored, notifications);
    }
}
