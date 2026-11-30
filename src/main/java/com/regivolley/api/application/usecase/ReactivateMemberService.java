package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.ReactivateMemberCommand;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.MemberStatus;
import com.regivolley.api.domain.repository.MemberRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * An administrator reactivates a deactivated member (US-08), who can then book again. The bookings cancelled on deactivation
 * stay cancelled. Reactivating an active member changes nothing; an erased member cannot come back.
 */
@Service
public class ReactivateMemberService implements ReactivateMemberUseCase {

    private static final Logger LOG = LoggerFactory.getLogger(ReactivateMemberService.class);

    private final MemberRepository members;
    private final UnitOfWork unitOfWork;

    public ReactivateMemberService(MemberRepository members, TransactionRunner transactions) {
        this.members = members;
        this.unitOfWork = new UnitOfWork(transactions);
    }

    @Override
    public Member execute(ReactivateMemberCommand command) {
        Member reactivated = unitOfWork.retrying(() -> attempt(command));
        // Audit line (threat model M5), by id only.
        LOG.info("Member reactivated: associationId={} memberId={} reactivatedBy={}", reactivated.associationId(), reactivated.id(),
                command.actor().memberId());
        return reactivated;
    }

    private Member attempt(ReactivateMemberCommand command) {
        var associationId = command.actor().associationId();
        Member actor = Lookups.member(members, associationId, command.actor().memberId());
        Permissions.requireAdmin(actor, "reactivate members");
        Member target = Lookups.member(members, associationId, command.memberId());
        if (target.status() == MemberStatus.ACTIVE) {
            return target;
        }
        return members.save(target.reactivate());
    }
}
