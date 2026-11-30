package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.ChangePasswordCommand;
import com.regivolley.api.application.exception.InvalidCredentialsException;
import com.regivolley.api.application.identity.Membership;
import com.regivolley.api.application.identity.UserAccount;
import com.regivolley.api.application.identity.UserStatus;
import com.regivolley.api.application.port.AccessTokenIssuer;
import com.regivolley.api.application.port.AttemptThrottle;
import com.regivolley.api.application.port.CommonPasswordList;
import com.regivolley.api.application.port.MembershipStore;
import com.regivolley.api.application.port.PasswordHasher;
import com.regivolley.api.application.port.PrincipalVerifier;
import com.regivolley.api.application.port.RefreshTokenStore;
import com.regivolley.api.application.port.SecretGenerator;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.application.port.UserAccountStore;
import com.regivolley.api.application.result.SessionTokens;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.repository.AssociationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * A signed-in account changes its password (threat model D-8, D-11). The current password is the proof: a stolen access token alone
 * cannot take the account over. Its check counts against the same per-email throttle as a login, so a session cannot be used to
 * guess the password faster than the login form allows. A wrong current password is a 422 on {@code currentPassword} (never a 401,
 * which would sign the caller out); the new one must satisfy {@link PasswordPolicy} and differ from the current one, else a 422 on
 * {@code newPassword}.
 *
 * <p>The change sets the hash and a new security stamp and revokes every refresh token, exactly like a reset, so every other
 * device is out at once. In the same transaction the caller gets a fresh session for the membership they are signed in with, so
 * the person who changed it stays signed in. Nothing is logged but ids.
 */
@Service
public class ChangePasswordService implements ChangePasswordUseCase {

    static final String CURRENT_FIELD = "currentPassword";
    static final String NEW_FIELD = "newPassword";

    private static final Logger LOG = LoggerFactory.getLogger(ChangePasswordService.class);

    private final UserAccountStore users;
    private final MembershipStore memberships;
    private final AssociationRepository associations;
    private final PasswordPolicy policy;
    private final PasswordHasher hasher;
    private final AttemptThrottle throttle;
    private final RefreshTokenStore refreshTokens;
    private final SecretGenerator secrets;
    private final SessionIssuer sessions;
    private final TransactionRunner transactions;
    private final Clock clock;

    public ChangePasswordService(UserAccountStore users, MembershipStore memberships, AssociationRepository associations,
                                 CommonPasswordList commonPasswords, PasswordHasher hasher, AttemptThrottle throttle,
                                 RefreshTokenStore refreshTokens, PrincipalVerifier verifier, AccessTokenIssuer accessTokens,
                                 SecretGenerator secrets, TransactionRunner transactions, Clock clock) {
        this.users = users;
        this.memberships = memberships;
        this.associations = associations;
        this.policy = new PasswordPolicy(commonPasswords);
        this.hasher = hasher;
        this.throttle = throttle;
        this.refreshTokens = refreshTokens;
        this.secrets = secrets;
        this.sessions = new SessionIssuer(refreshTokens, users, memberships, verifier, accessTokens, secrets, clock);
        this.transactions = transactions;
        this.clock = clock;
    }

    /**
     * @throws com.regivolley.api.application.exception.RateLimitExceededException if this account's email was tried too often
     * @throws InvalidFieldException                                               on {@code currentPassword} or {@code newPassword}
     * @throws InvalidCredentialsException                                         if the account or membership is no longer usable
     */
    @Override
    public SessionTokens execute(ChangePasswordCommand command) {
        UserAccount user = users.findById(command.userId())
                .filter(found -> found.status() == UserStatus.ACTIVE && found.hasPassword())
                .orElseThrow(InvalidCredentialsException::new);
        Membership membership = memberships.findByUserAndAssociation(user.id(), command.actor().associationId())
                .filter(found -> found.isConfirmed() && found.memberId().equals(command.actor().memberId()))
                .orElseThrow(InvalidCredentialsException::new);

        throttle.checkLogin(user.email().value());
        if (!hasher.matches(command.currentPassword(), user.passwordHash())) {
            LOG.info("Password change refused: reason=WRONG_CURRENT_PASSWORD userId={}", user.id());
            throw new InvalidFieldException(CURRENT_FIELD, "The current password is not correct");
        }
        checkNewPassword(command.newPassword(), user);
        String hash = hasher.hash(command.newPassword());

        return transactions.inNewTransaction(() -> {
            Instant now = clock.instant();
            users.setPassword(user.id(), hash, secrets.newSecret(), now);
            int revoked = refreshTokens.revokeAllOf(user.id(), now);
            UserAccount changed = users.findById(user.id()).orElseThrow(InvalidCredentialsException::new);
            LOG.info("Password changed: userId={} revokedTokens={}", user.id(), revoked);
            return sessions.open(changed, membership);
        });
    }

    private void checkNewPassword(String newPassword, UserAccount user) {
        try {
            policy.check(newPassword, user.email(), associationNamesOf(user));
        } catch (InvalidFieldException refused) {
            throw new InvalidFieldException(NEW_FIELD, refused.getMessage());
        }
        if (hasher.matches(newPassword, user.passwordHash())) {
            throw new InvalidFieldException(NEW_FIELD, "The new password must be different from the current one");
        }
    }

    private List<String> associationNamesOf(UserAccount user) {
        return memberships.findByUser(user.id()).stream()
                .map(found -> associations.findById(found.associationId()))
                .flatMap(Optional::stream)
                .map(Association::name)
                .toList();
    }
}
