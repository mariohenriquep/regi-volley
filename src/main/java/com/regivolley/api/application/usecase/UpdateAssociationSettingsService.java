package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.UpdateAssociationSettingsCommand;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.springframework.stereotype.Service;

/**
 * US-01, RN-01, RN-03, RN-10, RN-11. An administrator changes the association's details (name, NIF, locality, contact e-mail; the
 * short name is the public address and stays) and its timing rules (how many days ahead bookings open, the free-cancellation notice,
 * the monthly no-show limit, how many weeks of sessions are generated). The {@code Association} aggregate validates both; the
 * change is stored with its optimistic lock and retried in a new transaction when another edit (a level change) won the race.
 */
@Service
public class UpdateAssociationSettingsService implements UpdateAssociationSettingsUseCase {

    private final AssociationRepository associations;
    private final MemberRepository members;
    private final UnitOfWork unitOfWork;

    public UpdateAssociationSettingsService(AssociationRepository associations, MemberRepository members, TransactionRunner transactions) {
        this.associations = associations;
        this.members = members;
        this.unitOfWork = new UnitOfWork(transactions);
    }

    @Override
    public Association execute(UpdateAssociationSettingsCommand command) {
        return unitOfWork.retrying(() -> {
            Member admin = Lookups.member(members, command.actor().associationId(), command.actor().memberId());
            Permissions.requireAdmin(admin, "change the association's settings");
            Association association = Lookups.association(associations, command.actor().associationId());
            Association changed = association
                    .updateDetails(command.name(), command.nif(), command.locality(), command.contactEmail())
                    .changeRules(command.bookingWindowDays(), command.freeCancellationHours(), command.noShowLimit(),
                            command.sessionGenerationWeeks());
            return associations.save(changed);
        });
    }
}
