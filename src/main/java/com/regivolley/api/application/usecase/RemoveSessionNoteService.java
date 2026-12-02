package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.RemoveSessionNoteCommand;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.repository.MemberRepository;
import com.regivolley.api.domain.repository.SessionNoteRepository;
import com.regivolley.api.domain.repository.SessionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Issue #124. The coach of the session or an administrator removes the session's note; removing a note that is not there is not an
 * error (the outcome is the same). Anyone else is refused (403); another association's session is not found.
 */
@Service
public class RemoveSessionNoteService implements RemoveSessionNoteUseCase {

    private static final Logger LOG = LoggerFactory.getLogger(RemoveSessionNoteService.class);

    private final SessionRepository sessions;
    private final SessionNoteRepository notes;
    private final MemberRepository members;
    private final UnitOfWork unitOfWork;

    public RemoveSessionNoteService(SessionRepository sessions, SessionNoteRepository notes, MemberRepository members,
                                    TransactionRunner transactions) {
        this.sessions = sessions;
        this.notes = notes;
        this.members = members;
        this.unitOfWork = new UnitOfWork(transactions);
    }

    @Override
    public Void execute(RemoveSessionNoteCommand command) {
        unitOfWork.retrying(() -> {
            var associationId = command.actor().associationId();
            Member actor = Lookups.member(members, associationId, command.actor().memberId());
            Session session = Lookups.session(sessions, associationId, command.sessionId());
            Permissions.requireStaffOf(actor, session, "write this session's note");
            notes.deleteBySession(associationId, session.id());
            return null;
        });
        LOG.info("Session note removed: associationId={} sessionId={} removedBy={}", command.actor().associationId(),
                command.sessionId(), command.actor().memberId());
        return null;
    }
}
