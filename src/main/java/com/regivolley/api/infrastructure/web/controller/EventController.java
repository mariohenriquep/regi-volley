package com.regivolley.api.infrastructure.web.controller;

import com.regivolley.api.application.usecase.CancelEventUseCase;
import com.regivolley.api.application.usecase.EditEventUseCase;
import com.regivolley.api.application.usecase.ListEventsUseCase;
import com.regivolley.api.application.usecase.PublishEventUseCase;
import com.regivolley.api.infrastructure.security.AuthenticatedActor;
import com.regivolley.api.infrastructure.security.CurrentActor;
import com.regivolley.api.infrastructure.web.dto.EventRequest;
import com.regivolley.api.infrastructure.web.dto.EventResponse;
import com.regivolley.api.infrastructure.web.mapper.EventWebMapper;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** The events of the caller's association (US-25), for administrators (the use cases check). */
@RestController
@RequestMapping("/api/v1/events")
public class EventController {

    private final ListEventsUseCase listEvents;
    private final PublishEventUseCase publishEvent;
    private final EditEventUseCase editEvent;
    private final CancelEventUseCase cancelEvent;

    public EventController(ListEventsUseCase listEvents, PublishEventUseCase publishEvent, EditEventUseCase editEvent,
                           CancelEventUseCase cancelEvent) {
        this.listEvents = listEvents;
        this.publishEvent = publishEvent;
        this.editEvent = editEvent;
        this.cancelEvent = cancelEvent;
    }

    /** Every event of the association, past ones included, soonest first. */
    @GetMapping
    public List<EventResponse> list(@CurrentActor AuthenticatedActor caller) {
        return EventWebMapper.toResponses(listEvents.execute(EventWebMapper.listQuery(caller.actor())));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EventResponse publish(@CurrentActor AuthenticatedActor caller, @Valid @RequestBody EventRequest body) {
        return EventWebMapper.toResponse(publishEvent.execute(EventWebMapper.publishCommand(caller.actor(), body)));
    }

    @PutMapping("/{eventId}")
    public EventResponse edit(@CurrentActor AuthenticatedActor caller, @PathVariable UUID eventId,
                              @Valid @RequestBody EventRequest body) {
        return EventWebMapper.toResponse(editEvent.execute(EventWebMapper.editCommand(caller.actor(), eventId, body)));
    }

    @PostMapping("/{eventId}/cancellation")
    public EventResponse cancel(@CurrentActor AuthenticatedActor caller, @PathVariable UUID eventId) {
        return EventWebMapper.toResponse(cancelEvent.execute(EventWebMapper.cancelCommand(caller.actor(), eventId)));
    }
}
