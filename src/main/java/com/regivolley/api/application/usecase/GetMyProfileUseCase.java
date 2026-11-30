package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.MyProfileQuery;
import com.regivolley.api.domain.model.entity.Member;

/** A member reads their own contact details. */
public interface GetMyProfileUseCase extends UseCase<MyProfileQuery, Member> {
}
