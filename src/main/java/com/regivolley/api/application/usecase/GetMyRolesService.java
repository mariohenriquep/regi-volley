package com.regivolley.api.application.usecase;

import com.regivolley.api.application.port.LanguagePreferenceStore;
import com.regivolley.api.application.command.GetMyRolesQuery;
import com.regivolley.api.application.result.MyRoles;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.MemberRole;
import com.regivolley.api.domain.repository.MemberRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * The roles of the actor's own {@link Member}, read on every call (nothing is cached or put in the token, architecture.md section
 * 11), so a revoked role is gone on the next request. A deactivated member holds no powers whatever roles they were left with
 * ({@link Permissions}), so they are reported as a plain member. The tenant is the actor's. Reads only, except the caller's
 * language (issue #117), which the store writes in a transaction of its own.
 */
@Service
public class GetMyRolesService implements GetMyRolesUseCase {

    private static final Logger LOG = LoggerFactory.getLogger(GetMyRolesService.class);

    private final MemberRepository members;
    private final LanguagePreferenceStore languages;

    public GetMyRolesService(MemberRepository members, LanguagePreferenceStore languages) {
        this.members = members;
        this.languages = languages;
    }

    @Override
    public MyRoles execute(GetMyRolesQuery query) {
        Member actor = Lookups.member(members, query.actor().associationId(), query.actor().memberId());
        remember(query);
        return new MyRoles(actor.isActive() ? List.copyOf(actor.roles()) : List.of(MemberRole.MEMBER));
    }

    /**
     * The app asks for the roles each time it opens and after each change of language, so this is where the member's language is
     * kept for their emails (issue #117). Best effort: written only when it changed, and a failure (two first calls racing to
     * insert) never costs the caller their roles; the next call writes it.
     */
    private void remember(GetMyRolesQuery query) {
        try {
            languages.rememberForMember(query.actor().associationId(), query.actor().memberId(), query.language());
        } catch (RuntimeException e) {
            LOG.info("The member's language was not stored: associationId={} memberId={} cause={}", query.actor().associationId(),
                    query.actor().memberId(), e.getClass().getSimpleName());
        }
    }
}
