package com.regivolley.api.infrastructure.web.mapper;

import com.regivolley.api.application.command.Actor;
import com.regivolley.api.application.command.GetAssociationSettingsQuery;
import com.regivolley.api.application.command.UpdateAssociationSettingsCommand;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.valueobject.Nif;
import com.regivolley.api.infrastructure.web.dto.AssociationSettingsRequest;
import com.regivolley.api.infrastructure.web.dto.AssociationSettingsResponse;

/** The association's settings (US-01, RN-01, RN-03, RN-10, RN-11): the request to a command, the association back as the answer. */
public final class AssociationSettingsWebMapper {

    private AssociationSettingsWebMapper() {
    }

    public static GetAssociationSettingsQuery query(Actor actor) {
        return new GetAssociationSettingsQuery(actor);
    }

    public static UpdateAssociationSettingsCommand updateCommand(Actor actor, AssociationSettingsRequest body) {
        return new UpdateAssociationSettingsCommand(actor, body.name(), body.nif(), body.locality(), body.contactEmail(),
                body.bookingWindowDays(), body.freeCancellationHours(), body.noShowLimit(), body.sessionGenerationWeeks());
    }

    public static AssociationSettingsResponse toResponse(Association association) {
        return new AssociationSettingsResponse(association.id().value(), association.name(), association.shortName().value(),
                association.nif().map(Nif::value).orElse(null), association.locality(), association.contactEmail().value(),
                association.bookingPolicy().bookingWindowDays(), association.bookingPolicy().freeCancellationHours(),
                association.noShowPolicy().monthlyLimit(), association.sessionGenerationPolicy().windowWeeks());
    }
}
