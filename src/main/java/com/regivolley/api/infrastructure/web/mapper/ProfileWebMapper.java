package com.regivolley.api.infrastructure.web.mapper;

import com.regivolley.api.application.command.Actor;
import com.regivolley.api.application.command.MyProfileQuery;
import com.regivolley.api.application.command.UpdateMyProfileCommand;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.PhoneNumber;
import com.regivolley.api.infrastructure.web.dto.ProfileRequest;
import com.regivolley.api.infrastructure.web.dto.ProfileResponse;

/** The caller's own profile between the web DTOs and the use cases. */
public final class ProfileWebMapper {

    private ProfileWebMapper() {
    }

    public static MyProfileQuery query(Actor caller) {
        return new MyProfileQuery(caller);
    }

    public static UpdateMyProfileCommand command(Actor caller, ProfileRequest body) {
        return new UpdateMyProfileCommand(caller, body.name(), body.phone());
    }

    public static ProfileResponse toResponse(Member member) {
        return new ProfileResponse(member.name(), member.email().value(), member.phone().map(PhoneNumber::value).orElse(null));
    }
}
