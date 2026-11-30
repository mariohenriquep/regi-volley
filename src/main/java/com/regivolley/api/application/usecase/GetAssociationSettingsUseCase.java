package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.GetAssociationSettingsQuery;
import com.regivolley.api.domain.model.entity.Association;

/** An administrator reads their association's details and rules. */
public interface GetAssociationSettingsUseCase extends UseCase<GetAssociationSettingsQuery, Association> {
}
