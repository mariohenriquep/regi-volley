package com.regivolley.api.infrastructure.web.controller;

import com.regivolley.api.application.usecase.GetAssociationSettingsUseCase;
import com.regivolley.api.application.usecase.UpdateAssociationSettingsUseCase;
import com.regivolley.api.infrastructure.security.AuthenticatedActor;
import com.regivolley.api.infrastructure.security.CurrentActor;
import com.regivolley.api.infrastructure.web.dto.AssociationSettingsRequest;
import com.regivolley.api.infrastructure.web.dto.AssociationSettingsResponse;
import com.regivolley.api.infrastructure.web.mapper.AssociationSettingsWebMapper;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The caller's own association (US-01, RN-01, RN-03, RN-10, RN-11), for administrators (the use cases check): its details and the
 * timing rules. There is no id in the path: the association is always the token's.
 */
@RestController
@RequestMapping("/api/v1/association")
public class AssociationController {

    private final GetAssociationSettingsUseCase getSettings;
    private final UpdateAssociationSettingsUseCase updateSettings;

    public AssociationController(GetAssociationSettingsUseCase getSettings, UpdateAssociationSettingsUseCase updateSettings) {
        this.getSettings = getSettings;
        this.updateSettings = updateSettings;
    }

    @GetMapping
    public AssociationSettingsResponse get(@CurrentActor AuthenticatedActor caller) {
        return AssociationSettingsWebMapper.toResponse(getSettings.execute(AssociationSettingsWebMapper.query(caller.actor())));
    }

    @PutMapping
    public AssociationSettingsResponse update(@CurrentActor AuthenticatedActor caller, @Valid @RequestBody AssociationSettingsRequest body) {
        return AssociationSettingsWebMapper.toResponse(
                updateSettings.execute(AssociationSettingsWebMapper.updateCommand(caller.actor(), body)));
    }
}
