package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.Actor;
import com.regivolley.api.application.command.ChangePasswordCommand;
import com.regivolley.api.application.exception.InvalidCredentialsException;
import com.regivolley.api.application.exception.InvalidRefreshTokenException;
import com.regivolley.api.application.exception.RateLimitExceededException;
import com.regivolley.api.application.identity.UserAccount;
import com.regivolley.api.application.identity.UserStatus;
import com.regivolley.api.application.port.AttemptThrottle;
import com.regivolley.api.application.port.CommonPasswordList;
import com.regivolley.api.application.result.SessionTokens;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.model.valueobject.MemberId;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.function.Executable;

import java.time.Duration;
import java.util.Set;

import static com.regivolley.api.application.usecase.CredentialsHarness.EMAIL;
import static com.regivolley.api.application.usecase.CredentialsHarness.PASSWORD;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

/** Threat model D-8, D-11: a signed-in change proves the current password, ends every other session and keeps the caller in. */
class ChangePasswordServiceTest {

    private static final String NEW_PASSWORD = "a brand new passphrase";

    private final SessionTestSupport t = new SessionTestSupport();
    private final AttemptThrottle throttle = mock(AttemptThrottle.class);
    private final CommonPasswordList common = password -> Set.of("password123").contains(password.toLowerCase());
    private final ChangePasswordService change = new ChangePasswordService(t.h.stores.users, t.h.stores.memberships, t.h.associations,
            common, t.h.hasher, throttle, t.tokens, t.h.verifier, t.h.accessTokens, t.h.secrets, t.h.transactions, t.h.clock);

    private ChangePasswordCommand command(String current, String next) {
        return new ChangePasswordCommand(t.user.id(), new Actor(t.h.association.id(), t.h.member.id()), current, next);
    }

    private UserAccount stored() {
        return t.h.stores.users.byId.get(t.user.id());
    }

    @Test
    void changesThePasswordEndsEveryOtherSessionAndOpensAFreshOne() {
        // Arrange
        SessionTokens phone = t.open();
        String oldStamp = t.user.securityStamp();

        // Act
        SessionTokens fresh = change.execute(command(PASSWORD, NEW_PASSWORD));

        // Assert
        assertThat(stored().passwordHash()).isEqualTo(t.h.hasher.hash(NEW_PASSWORD));
        assertThat(stored().securityStamp()).isNotEqualTo(oldStamp);
        Executable phoneRefresh = () -> t.refresh(phone.refreshToken());
        assertThrows(InvalidRefreshTokenException.class, phoneRefresh);
        assertThat(fresh.accessToken()).endsWith(stored().securityStamp());
        assertThat(t.refresh(fresh.refreshToken()).accessToken()).isNotBlank();
        verify(throttle).checkLogin(EMAIL);
    }

    @Test
    void anAccessTokenCarryingTheOldStampIsRejectedAfterwards() {
        // Arrange
        String oldStamp = t.user.securityStamp();
        change.execute(command(PASSWORD, NEW_PASSWORD));

        // Act
        var rejection = t.h.verifier.rejectionReason(t.user.id(), t.h.association.id(), t.h.member.id(), oldStamp);

        // Assert
        assertThat(rejection).contains("STAMP_MISMATCH");
    }

    @Test
    void aWrongCurrentPasswordIsAFieldErrorAndChangesNothing() {
        // Arrange
        String oldHash = stored().passwordHash();
        Executable act = () -> change.execute(command("not the password at all", NEW_PASSWORD));

        // Act
        InvalidFieldException ex = assertThrows(InvalidFieldException.class, act);

        // Assert
        assertThat(ex.field()).isEqualTo("currentPassword");
        assertThat(stored().passwordHash()).isEqualTo(oldHash);
    }

    @Test
    void aNewPasswordThePolicyRefusesIsAFieldErrorOnTheNewPassword() {
        // Arrange
        Executable tooShort = () -> change.execute(command(PASSWORD, "short"));
        Executable common = () -> change.execute(command(PASSWORD, "password123"));
        Executable theEmail = () -> change.execute(command(PASSWORD, EMAIL));

        // Act
        InvalidFieldException shortEx = assertThrows(InvalidFieldException.class, tooShort);
        InvalidFieldException commonEx = assertThrows(InvalidFieldException.class, common);
        InvalidFieldException emailEx = assertThrows(InvalidFieldException.class, theEmail);

        // Assert
        assertThat(shortEx.field()).isEqualTo("newPassword");
        assertThat(shortEx.getMessage()).contains("between 10 and 128");
        assertThat(commonEx.field()).isEqualTo("newPassword");
        assertThat(emailEx.field()).isEqualTo("newPassword");
    }

    @Test
    void theNewPasswordMustDifferFromTheCurrentOne() {
        // Arrange
        Executable act = () -> change.execute(command(PASSWORD, PASSWORD));

        // Act
        InvalidFieldException ex = assertThrows(InvalidFieldException.class, act);

        // Assert
        assertThat(ex.field()).isEqualTo("newPassword");
        assertThat(ex.getMessage()).isEqualTo("The new password must be different from the current one");
    }

    @Test
    void theThrottleIsTakenBeforeThePasswordIsChecked() {
        // Arrange
        doThrow(new RateLimitExceededException(Duration.ofMinutes(15))).when(throttle).checkLogin(EMAIL);
        String oldHash = stored().passwordHash();
        Executable act = () -> change.execute(command(PASSWORD, NEW_PASSWORD));

        // Act
        assertThrows(RateLimitExceededException.class, act);

        // Assert
        assertThat(stored().passwordHash()).isEqualTo(oldHash);
    }

    @Test
    void aDisabledAccountIsRefusedAsInvalidCredentials() {
        // Arrange
        UserAccount u = stored();
        t.h.stores.users.byId.put(u.id(), new UserAccount(u.id(), u.email(), UserStatus.DISABLED, u.passwordHash(),
                u.securityStamp(), u.createdAt(), u.updatedAt()));
        Executable act = () -> change.execute(command(PASSWORD, NEW_PASSWORD));

        // Act
        InvalidCredentialsException ex = assertThrows(InvalidCredentialsException.class, act);

        // Assert
        assertThat(ex.getMessage()).isEqualTo("Invalid credentials");
        assertThat(stored().passwordHash()).isEqualTo(u.passwordHash());
    }

    @Test
    void aMemberTheAccountIsNotSignedInAsIsRefusedAsInvalidCredentials() {
        // Arrange
        Actor someoneElse = new Actor(t.h.association.id(), MemberId.generate());
        Executable act = () -> change.execute(new ChangePasswordCommand(t.user.id(), someoneElse, PASSWORD, NEW_PASSWORD));

        // Act
        InvalidCredentialsException ex = assertThrows(InvalidCredentialsException.class, act);

        // Assert
        assertThat(ex.getMessage()).isEqualTo("Invalid credentials");
        assertThat(stored().passwordHash()).isEqualTo(t.h.hasher.hash(PASSWORD));
    }

    @Test
    void neverPrintsTheCredentials() {
        // Arrange
        ChangePasswordCommand command = command(PASSWORD, NEW_PASSWORD);

        // Act
        String printed = command.toString();

        // Assert
        assertThat(printed).doesNotContain(PASSWORD).doesNotContain(NEW_PASSWORD);
    }
}
