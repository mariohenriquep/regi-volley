package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.ChangePasswordCommand;
import com.regivolley.api.application.result.SessionTokens;

/** A signed-in account changes its password; every other session ends and the caller gets a fresh one. */
public interface ChangePasswordUseCase extends UseCase<ChangePasswordCommand, SessionTokens> {
}
