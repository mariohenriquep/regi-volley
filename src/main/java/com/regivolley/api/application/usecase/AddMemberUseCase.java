package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.AddMemberCommand;
import com.regivolley.api.domain.model.entity.Member;

/** #41: an administrator adds a member (or a coach) directly; they get an activation link by email. */
public interface AddMemberUseCase extends UseCase<AddMemberCommand, Member> {
}
