package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.AddExtraSessionCommand;
import com.regivolley.api.domain.model.entity.Session;

/** Adds one session to a group outside its weekly schedule. */
public interface AddExtraSessionUseCase extends UseCase<AddExtraSessionCommand, Session> {
}
