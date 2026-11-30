package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.EventDetails;
import com.regivolley.api.application.command.PublishEventCommand;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.domain.factory.EventFactory;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.EventRegistration;
import com.regivolley.api.domain.repository.EventRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.springframework.stereotype.Service;

import java.time.Clock;

/** US-25. An administrator publishes an event of their association; it is listed publicly at once. */
@Service
public class PublishEventService implements PublishEventUseCase {

    private final MemberRepository members;
    private final EventRepository events;
    private final UnitOfWork unitOfWork;
    private final Clock clock;

    public PublishEventService(MemberRepository members, EventRepository events, TransactionRunner transactions, Clock clock) {
        this.members = members;
        this.events = events;
        this.unitOfWork = new UnitOfWork(transactions);
        this.clock = clock;
    }

    @Override
    public Event execute(PublishEventCommand command) {
        var associationId = command.actor().associationId();
        EventDetails details = command.details();
        Event event = EventFactory.publish(associationId, details.title(), EventTimes.start(details), EventTimes.end(details),
                details.location(), details.district(), details.description(),
                EventRegistration.of(details.registrationLink(), details.registrationEmail()), clock);
        return unitOfWork.retrying(() -> {
            Member admin = Lookups.member(members, associationId, command.actor().memberId());
            Permissions.requireAdmin(admin, "publish events");
            return events.save(event);
        });
    }
}
