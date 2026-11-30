package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.EditEventCommand;
import com.regivolley.api.domain.model.entity.Event;

/** US-25: an administrator edits an event. */
public interface EditEventUseCase extends UseCase<EditEventCommand, Event> {
}
