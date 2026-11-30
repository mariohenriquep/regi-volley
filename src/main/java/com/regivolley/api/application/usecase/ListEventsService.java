package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.ListEventsQuery;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.repository.EventRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.springframework.stereotype.Service;

import java.util.List;

/** US-25. An administrator lists every event of their association, soonest first. Read only, so no transaction of its own. */
@Service
public class ListEventsService implements ListEventsUseCase {

    private final MemberRepository members;
    private final EventRepository events;

    public ListEventsService(MemberRepository members, EventRepository events) {
        this.members = members;
        this.events = events;
    }

    @Override
    public List<Event> execute(ListEventsQuery query) {
        var associationId = query.actor().associationId();
        Member admin = Lookups.member(members, associationId, query.actor().memberId());
        Permissions.requireAdmin(admin, "list events");
        return events.findAllByAssociation(associationId);
    }
}
