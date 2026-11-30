package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.EraseMemberCommand;
import com.regivolley.api.application.port.CredentialsEraser;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.application.result.MemberErased;
import com.regivolley.api.domain.model.entity.JoinRequest;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.repository.JoinRequestRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Clock;

/**
 * RGPD erasure on the person's request (threat model section 6), done by an administrator of their association.
 *
 * <p>The member must be deactivated first ({@code Member.erase}): deactivation already cancelled their future bookings and, through
 * {@link AdminGuard}, kept the association's last administrator, so an erasure never needs either. In one transaction, retried on
 * a lost race, the member is anonymised and so is every join request their email made in this association (the email is read
 * before it becomes a placeholder). Attendance, payments and the level history stay, linked to the anonymised id.
 *
 * <p>Then {@link CredentialsEraser} deletes the membership, and the account with its tokens and links when that was the only one;
 * the principal check already refuses an anonymised member, so nobody can act as them in between. If that step fails it is
 * reported, not thrown: running the erasure again skips the done part and repeats it. One audit line, ids only.
 */
@Service
public class EraseMemberService implements EraseMemberUseCase {

    private static final Logger LOG = LoggerFactory.getLogger(EraseMemberService.class);

    private final MemberRepository members;
    private final JoinRequestRepository joinRequests;
    private final CredentialsEraser credentials;
    private final UnitOfWork unitOfWork;
    private final Clock clock;

    public EraseMemberService(MemberRepository members, JoinRequestRepository joinRequests, CredentialsEraser credentials,
                              TransactionRunner transactions, Clock clock) {
        this.members = members;
        this.joinRequests = joinRequests;
        this.credentials = credentials;
        this.unitOfWork = new UnitOfWork(transactions);
        this.clock = clock;
    }

    @Override
    public MemberErased execute(EraseMemberCommand command) {
        AssociationId associationId = command.actor().associationId();
        Member erased = unitOfWork.retrying(() -> erase(command));
        boolean credentialsErased = eraseCredentials(associationId, erased);
        LOG.info("Member erased: associationId={} memberId={} erasedBy={} credentialsErased={}", associationId, erased.id(),
                command.actor().memberId(), credentialsErased);
        return new MemberErased(erased, credentialsErased);
    }

    private Member erase(EraseMemberCommand command) {
        AssociationId associationId = command.actor().associationId();
        Member actor = Lookups.member(members, associationId, command.actor().memberId());
        Permissions.requireAdmin(actor, "erase members' personal data");
        Member target = Lookups.member(members, associationId, command.memberId());
        if (target.isAnonymised()) {
            return target;
        }
        Member saved = members.save(target.erase(clock));
        for (JoinRequest request : joinRequests.findByEmail(associationId, target.email())) {
            joinRequests.save(request.anonymise(clock));
        }
        return saved;
    }

    private boolean eraseCredentials(AssociationId associationId, Member erased) {
        try {
            credentials.erase(associationId, erased.id());
            return true;
        } catch (RuntimeException e) {
            LOG.error("Erasing member {}: the sign-in account could not be erased: {}", erased.id(), e.getClass().getSimpleName());
            return false;
        }
    }
}
