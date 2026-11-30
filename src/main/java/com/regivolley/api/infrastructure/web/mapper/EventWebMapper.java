package com.regivolley.api.infrastructure.web.mapper;

import com.regivolley.api.application.command.Actor;
import com.regivolley.api.application.command.CancelEventCommand;
import com.regivolley.api.application.command.EditEventCommand;
import com.regivolley.api.application.command.EventDetails;
import com.regivolley.api.application.command.ListEventsQuery;
import com.regivolley.api.application.command.ListPublicEventsQuery;
import com.regivolley.api.application.command.PublishEventCommand;
import com.regivolley.api.application.result.PublicEvent;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.model.entity.Event;
import com.regivolley.api.domain.model.valueobject.District;
import com.regivolley.api.domain.model.valueobject.EmailAddress;
import com.regivolley.api.domain.model.valueobject.EventId;
import com.regivolley.api.infrastructure.web.dto.EventRequest;
import com.regivolley.api.infrastructure.web.dto.EventResponse;
import com.regivolley.api.infrastructure.web.dto.PublicEventResponse;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/** Events (US-25, US-26). */
public final class EventWebMapper {

    private EventWebMapper() {
    }

    public static PublishEventCommand publishCommand(Actor actor, EventRequest body) {
        return new PublishEventCommand(actor, details(body));
    }

    public static EditEventCommand editCommand(Actor actor, UUID eventId, EventRequest body) {
        return new EditEventCommand(actor, EventId.of(eventId), details(body));
    }

    public static CancelEventCommand cancelCommand(Actor actor, UUID eventId) {
        return new CancelEventCommand(actor, EventId.of(eventId));
    }

    public static ListEventsQuery listQuery(Actor actor) {
        return new ListEventsQuery(actor);
    }

    /** A blank district or association is "any"; a district that is not one of the list is refused on {@code district}. */
    public static ListPublicEventsQuery publicQuery(LocalDate from, LocalDate to, String district, String association) {
        return new ListPublicEventsQuery(from, to, isBlank(district) ? null : district(district),
                isBlank(association) ? null : association.trim());
    }

    private static EventDetails details(EventRequest body) {
        return new EventDetails(body.title(), body.date(), body.startTime(), body.endTime(), body.location(),
                district(body.district()), body.description(), body.registrationLink(), body.registrationEmail());
    }

    private static District district(String raw) {
        String code = raw.trim().toUpperCase(Locale.ROOT);
        return Arrays.stream(District.values()).filter(district -> district.name().equals(code)).findFirst()
                .orElseThrow(() -> new InvalidFieldException("district", "Choose a district from the list"));
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    public static EventResponse toResponse(Event event) {
        return new EventResponse(event.id().value(), event.title(), event.startsAt(), event.endsAt(), event.location(),
                event.district().name(), event.district().displayName(), event.description().orElse(null),
                event.registration().linkValue().orElse(null),
                event.registration().emailValue().map(EmailAddress::value).orElse(null), event.status().name());
    }

    public static List<EventResponse> toResponses(List<Event> events) {
        return events.stream().map(EventWebMapper::toResponse).toList();
    }

    public static List<PublicEventResponse> toPublicResponses(List<PublicEvent> events) {
        return events.stream().map(EventWebMapper::toPublicResponse).toList();
    }

    private static PublicEventResponse toPublicResponse(PublicEvent entry) {
        Event event = entry.event();
        return new PublicEventResponse(event.id().value(), event.title(), event.startsAt(), event.endsAt(), event.location(),
                event.district().name(), event.district().displayName(), event.description().orElse(null),
                event.registration().linkValue().orElse(null),
                event.registration().emailValue().map(EmailAddress::value).orElse(null), event.status().name(),
                entry.associationName(), entry.associationShortName());
    }
}
