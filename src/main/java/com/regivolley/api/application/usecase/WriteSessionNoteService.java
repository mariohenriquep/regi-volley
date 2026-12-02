package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.WriteSessionNoteCommand;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.application.result.SessionNoteDetails;
import com.regivolley.api.domain.factory.SessionNoteFactory;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.entity.Session;
import com.regivolley.api.domain.model.entity.SessionNote;
import com.regivolley.api.domain.repository.MemberRepository;
import com.regivolley.api.domain.repository.SessionNoteRepository;
import com.regivolley.api.domain.repository.SessionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Clock;

/**
 * Issue #124. The coach of the session or an administrator writes the session's note, or rewrites the one there is; the note keeps
 * who wrote it last and when. Anyone else is refused (403), whatever the screen offers; another association's session is not found.
 * A note can be written whatever the session's state, so the staff can still explain a cancellation or leave a word afterwards.
 * Each attempt runs in a new transaction and a lost race is retried (architecture.md section 10).
 */
@Service
public class WriteSessionNoteService implements WriteSessionNoteUseCase {

    private static final Logger LOG = LoggerFactory.getLogger(WriteSessionNoteService.class);

    private final SessionRepository sessions;
    private final SessionNoteRepository notes;
    private final MemberRepository members;
    private final UnitOfWork unitOfWork;
    private final Clock clock;

    public WriteSessionNoteService(SessionRepository sessions, SessionNoteRepository notes, MemberRepository members,
                                   TransactionRunner transactions, Clock clock) {
        this.sessions = sessions;
        this.notes = notes;
        this.members = members;
        this.unitOfWork = new UnitOfWork(transactions);
        this.clock = clock;
    }

    @Override
    public SessionNoteDetails execute(WriteSessionNoteCommand command) {
        SessionNoteDetails written = unitOfWork.retrying(() -> {
            var associationId = command.actor().associationId();
            Member actor = Lookups.member(members, associationId, command.actor().memberId());
            Session session = Lookups.session(sessions, associationId, command.sessionId());
            Permissions.requireStaffOf(actor, session, "write this session's note");
            SessionNote note = notes.findBySession(associationId, session.id())
                    .map(existing -> existing.edit(command.text(), actor.id(), clock))
                    .orElseGet(() -> SessionNoteFactory.write(session, command.text(), actor.id(), clock));
            SessionNote stored = notes.save(note);
            return new SessionNoteDetails(stored.text(), actor.name(), stored.updatedAt());
        });
        // Audit line (threat model M5), by id only: the text is free-form.
        LOG.info("Session note written: associationId={} sessionId={} writtenBy={}", command.actor().associationId(),
                command.sessionId(), command.actor().memberId());
        return written;
    }
}
