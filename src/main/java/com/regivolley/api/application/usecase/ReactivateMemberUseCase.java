package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.ReactivateMemberCommand;
import com.regivolley.api.domain.model.entity.Member;

/** US-08: an administrator reactivates a deactivated member. */
public interface ReactivateMemberUseCase extends UseCase<ReactivateMemberCommand, Member> {
}
