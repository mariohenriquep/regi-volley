package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.UpdateMyProfileCommand;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.PhoneNumber;
import com.regivolley.api.domain.repository.MemberRepository;
import org.springframework.stereotype.Service;

/**
 * RGPD rectification: the caller corrects their own name and phone. The {@code Member} validates both and keeps the email, the
 * sign-in identity. Saved with the member's optimistic lock and retried in a new transaction when an administrator's change (a
 * level, a role) won the race, so neither edit is lost.
 */
@Service
public class UpdateMyProfileService implements UpdateMyProfileUseCase {

    private final MemberRepository members;
    private final UnitOfWork unitOfWork;

    public UpdateMyProfileService(MemberRepository members, TransactionRunner transactions) {
        this.members = members;
        this.unitOfWork = new UnitOfWork(transactions);
    }

    @Override
    public Member execute(UpdateMyProfileCommand command) {
        PhoneNumber phone = PhoneNumber.of(command.phone());
        return unitOfWork.retrying(() -> {
            Member member = Lookups.member(members, command.actor().associationId(), command.actor().memberId());
            return members.save(member.changeContact(command.name(), phone));
        });
    }
}
