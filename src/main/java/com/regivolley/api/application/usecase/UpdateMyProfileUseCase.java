package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.UpdateMyProfileCommand;
import com.regivolley.api.domain.model.entity.Member;

/** A member corrects their own name and phone (RGPD rectification). */
public interface UpdateMyProfileUseCase extends UseCase<UpdateMyProfileCommand, Member> {
}
