package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.EditEventCommand;
import com.regivolley.api.application.command.EventDetails;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.EventRegistration;
import com.regivolley.api.domain.repository.EventRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.springframework.stereotype.Service;

import java.time.Clock;

/** US-25. An administrator edits an event of their association; an event of another association is not found. */
@Service
public class EditEventService implements EditEventUseCase {

    private final MemberRepository members;
    private final EventRepository events;
    private final UnitOfWork unitOfWork;
    private final Clock clock;

    public EditEventService(MemberRepository members, EventRepository events, TransactionRunner transactions, Clock clock) {
        this.members = members;
        this.events = events;
        this.unitOfWork = new UnitOfWork(transactions);
        this.clock = clock;
    }

    @Override
    public Event execute(EditEventCommand command) {
        EventDetails details = command.details();
        EventRegistration registration = EventRegistration.of(details.registrationLink(), details.registrationEmail());
        return unitOfWork.retrying(() -> {
            var associationId = command.actor().associationId();
            Member admin = Lookups.member(members, associationId, command.actor().memberId());
            Permissions.requireAdmin(admin, "edit events");
            Event event = Lookups.event(events, associationId, command.eventId());
            return events.save(event.edit(details.title(), EventTimes.start(details), EventTimes.end(details), details.location(),
                    details.district(), details.description(), registration, clock));
        });
    }
}
