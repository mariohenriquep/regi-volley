package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.UpdateAssociationSettingsCommand;
import com.regivolley.api.domain.model.entity.Association;

/** An administrator changes their association's details and rules. */
public interface UpdateAssociationSettingsUseCase extends UseCase<UpdateAssociationSettingsCommand, Association> {
}
