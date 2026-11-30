package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.MyProfileQuery;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.repository.MemberRepository;
import org.springframework.stereotype.Service;

/** The caller's own member, read in the tenant and as the member of the token: there is no id to ask for anyone else's. */
@Service
public class GetMyProfileService implements GetMyProfileUseCase {

    private final MemberRepository members;

    public GetMyProfileService(MemberRepository members) {
        this.members = members;
    }

    @Override
    public Member execute(MyProfileQuery query) {
        return Lookups.member(members, query.actor().associationId(), query.actor().memberId());
    }
}
