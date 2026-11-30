package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.EraseMemberCommand;
import com.regivolley.api.application.result.MemberErased;

/** RGPD erasure on request: an administrator erases a deactivated member's personal data. */
public interface EraseMemberUseCase extends UseCase<EraseMemberCommand, MemberErased> {
}
