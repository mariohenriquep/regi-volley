package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.AddExtraSessionCommand;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.exception.NotAllowedException;
import com.regivolley.api.domain.factory.SessionFactory;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.model.entity.TrainingGroup;
import com.regivolley.api.domain.model.valueobject.MemberRole;
import com.regivolley.api.domain.model.valueobject.ScheduledOccurrence;
import com.regivolley.api.domain.repository.MemberRepository;
import com.regivolley.api.domain.repository.SessionRepository;
import com.regivolley.api.domain.repository.TrainingGroupRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Clock;

/**
 * The coach of an active group or an administrator adds one session outside the group's weekly schedule (a make-up session, a
 * practice before a tournament). It opens for booking like any other: same levels, same booking window, the group's coach, and the
 * group's capacity unless another is given. It must start in the future and clash with no other session of the group; it stands for
 * no regular occurrence, so generation leaves it alone.
 */
@Service
public class AddExtraSessionService implements AddExtraSessionUseCase {

    private static final Logger LOG = LoggerFactory.getLogger(AddExtraSessionService.class);

    private final SessionRepository sessions;
    private final TrainingGroupRepository groups;
    private final MemberRepository members;
    private final UnitOfWork unitOfWork;
    private final Clock clock;

    public AddExtraSessionService(SessionRepository sessions, TrainingGroupRepository groups, MemberRepository members,
                                  TransactionRunner transactions, Clock clock) {
        this.sessions = sessions;
        this.groups = groups;
        this.members = members;
        this.unitOfWork = new UnitOfWork(transactions);
        this.clock = clock;
    }

    @Override
    public Session execute(AddExtraSessionCommand command) {
        ScheduledOccurrence time = SessionTimes.on(command.date(), command.startTime(), command.durationMinutes());
        if (!clock.instant().isBefore(time.startsAt())) {
            throw new InvalidFieldException("date", "The session must start in the future");
        }
        Session added = unitOfWork.retrying(() -> attempt(command, time));
        // Audit line (threat model M5), by id only.
        LOG.info("Extra session added: associationId={} sessionId={} trainingGroupId={} startsAt={} addedBy={}", added.associationId(),
                added.id(), added.trainingGroupId(), added.startsAt(), command.actor().memberId());
        return added;
    }

    private Session attempt(AddExtraSessionCommand command, ScheduledOccurrence time) {
        var associationId = command.actor().associationId();
        Member actor = Lookups.member(members, associationId, command.actor().memberId());
        TrainingGroup group = Lookups.group(groups, associationId, command.trainingGroupId());
        boolean coachOfGroup = actor.isActive() && actor.hasRole(MemberRole.COACH) && actor.id().equals(group.coachId());
        if (!Permissions.isAdmin(actor) && !coachOfGroup) {
            throw new NotAllowedException("add a session to this group");
        }
        Session extra = SessionFactory.createExtra(group, time.startsAt(), time.endsAt(), command.capacity());
        extra.requireFreeTimeAmong(sessions.findByTrainingGroupStartingBetween(associationId, group.id(),
                time.startsAt().minus(SessionTimes.LONGEST), time.endsAt()));
        return sessions.save(extra);
    }
}
