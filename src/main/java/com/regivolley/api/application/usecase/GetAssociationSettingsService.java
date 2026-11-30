package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.GetAssociationSettingsQuery;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.springframework.stereotype.Service;

/**
 * US-01, RN-01, RN-03, RN-10, RN-11. An administrator reads their association: its details and the timing rules the other screens
 * apply. The tenant is the actor's. Read only, so no transaction of its own.
 */
@Service
public class GetAssociationSettingsService implements GetAssociationSettingsUseCase {

    private final MemberRepository members;
    private final AssociationRepository associations;

    public GetAssociationSettingsService(MemberRepository members, AssociationRepository associations) {
        this.members = members;
        this.associations = associations;
    }

    @Override
    public Association execute(GetAssociationSettingsQuery query) {
        var associationId = query.actor().associationId();
        Member admin = Lookups.member(members, associationId, query.actor().memberId());
        Permissions.requireAdmin(admin, "see the association's settings");
        return Lookups.association(associations, associationId);
    }
}
