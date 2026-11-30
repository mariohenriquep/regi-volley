package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.ActivateAccountCommand;
import com.regivolley.api.application.exception.InvalidLinkException;
import com.regivolley.api.application.identity.AccountLinkPurpose;
import com.regivolley.api.application.identity.EmailLink;
import com.regivolley.api.application.identity.Membership;
import com.regivolley.api.application.port.CommonPasswordList;
import com.regivolley.api.application.port.EmailLinkStore;
import com.regivolley.api.application.port.MembershipStore;
import com.regivolley.api.application.port.PasswordHasher;
import com.regivolley.api.application.port.RefreshTokenStore;
import com.regivolley.api.application.port.SecretGenerator;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.application.port.UserAccountStore;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.GdprConsent;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.springframework.stereotype.Service;

import java.time.Clock;

/**
 * Consumes a ACTIVATION link (threat model D-11): the link must be valid and unspent, the password must satisfy the policy, and
 * consuming it sets the password, changes the security stamp and revokes every refresh token. The rules are in
 * {@link CredentialLinkConsumer}. Every unusable link is the same {@link InvalidLinkException}.
 *
 * <p>A member an administrator added directly (#41) has given no RGPD consent yet: they give it here, and activation is refused on
 * the {@code consent} field until they do (the link is not spent). A member who consented when they asked to join keeps that consent.
 */
@Service
public class ActivateAccountService implements ActivateAccountUseCase {

    private final CredentialLinkConsumer consumer;
    private final MembershipStore memberships;
    private final MemberRepository members;
    private final Clock clock;

    public ActivateAccountService(EmailLinkStore links, UserAccountStore users, MembershipStore memberships, MemberRepository members,
                                  AssociationRepository associations, CommonPasswordList commonPasswords, PasswordHasher hasher,
                                  RefreshTokenStore refreshTokens, SecretGenerator secrets, TransactionRunner transactions, Clock clock) {
        this.consumer = new CredentialLinkConsumer(links, users, memberships, associations, commonPasswords, hasher, refreshTokens,
                secrets, transactions, clock);
        this.memberships = memberships;
        this.members = members;
        this.clock = clock;
    }

    @Override
    public Void execute(ActivateAccountCommand command) {
        consumer.consume(command.token(), command.password(), AccountLinkPurpose.ACTIVATION,
                link -> consentStep(link, command.acceptedPolicyVersion()));
        return null;
    }

    private Runnable consentStep(EmailLink link, String acceptedPolicyVersion) {
        Membership membership = memberships.findById(link.membershipId()).orElseThrow(InvalidLinkException::new);
        Member member = members.findById(membership.associationId(), membership.memberId()).orElseThrow(InvalidLinkException::new);
        if (member.consent().isPresent()) {
            return () -> { };
        }
        if (acceptedPolicyVersion == null || acceptedPolicyVersion.isBlank()) {
            throw new InvalidFieldException("consent", "Accept the privacy policy to activate your account");
        }
        GdprConsent consent = GdprConsent.record(true, acceptedPolicyVersion, clock);
        return () -> members.save(member.recordConsent(consent));
    }
}
