package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.PublishEventCommand;
import com.regivolley.api.domain.model.entity.Event;

/** US-25: an administrator publishes an event. */
public interface PublishEventUseCase extends UseCase<PublishEventCommand, Event> {
}
