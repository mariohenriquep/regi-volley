package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.CancelEventCommand;
import com.regivolley.api.domain.model.entity.Event;

/** US-25: an administrator cancels an event; it stays listed, marked as cancelled. */
public interface CancelEventUseCase extends UseCase<CancelEventCommand, Event> {
}
