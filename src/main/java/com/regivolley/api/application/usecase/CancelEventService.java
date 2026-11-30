package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.CancelEventCommand;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.repository.EventRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.springframework.stereotype.Service;

import java.time.Clock;

/**
 * An administrator cancels an event of their association. It stays in the public list, marked as cancelled, until it would have
 * ended. Cancelling it again answers the cancelled event and writes nothing.
 */
@Service
public class CancelEventService implements CancelEventUseCase {

    private final MemberRepository members;
    private final EventRepository events;
    private final UnitOfWork unitOfWork;
    private final Clock clock;

    public CancelEventService(MemberRepository members, EventRepository events, TransactionRunner transactions, Clock clock) {
        this.members = members;
        this.events = events;
        this.unitOfWork = new UnitOfWork(transactions);
        this.clock = clock;
    }

    @Override
    public Event execute(CancelEventCommand command) {
        return unitOfWork.retrying(() -> {
            var associationId = command.actor().associationId();
            Member admin = Lookups.member(members, associationId, command.actor().memberId());
            Permissions.requireAdmin(admin, "cancel events");
            Event event = Lookups.event(events, associationId, command.eventId());
            if (event.isCancelled()) {
                return event;
            }
            return events.save(event.cancel(clock));
        });
    }
}
