package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.ListEventsQuery;
import com.regivolley.api.domain.model.entity.Event;

import java.util.List;

/** US-25: an administrator lists the events of their association. */
public interface ListEventsUseCase extends UseCase<ListEventsQuery, List<Event>> {
}
