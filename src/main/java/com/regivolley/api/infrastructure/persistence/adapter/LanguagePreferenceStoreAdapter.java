package com.regivolley.api.infrastructure.persistence.adapter;

import com.regivolley.api.application.port.LanguagePreferenceStore;
import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.JoinRequestId;
import com.regivolley.api.domain.model.valueobject.Language;
import com.regivolley.api.domain.model.valueobject.MemberId;
import com.regivolley.api.infrastructure.persistence.entity.JoinRequestLanguageJpaEntity;
import com.regivolley.api.infrastructure.persistence.entity.MemberLanguageJpaEntity;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/**
 * {@link LanguagePreferenceStore} on Spring Data JPA (issue #117). Every read names the association, so another tenant's member or
 * request has no language here (architecture.md section 8). A value the database holds that this version does not know reads as
 * absent, and the mail then goes in English.
 */
@Component
public class LanguagePreferenceStoreAdapter implements LanguagePreferenceStore {

    private final MemberLanguageJpaRepository members;
    private final JoinRequestLanguageJpaRepository joinRequests;

    public LanguagePreferenceStoreAdapter(MemberLanguageJpaRepository members, JoinRequestLanguageJpaRepository joinRequests) {
        this.members = members;
        this.joinRequests = joinRequests;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Language> ofMember(AssociationId associationId, MemberId memberId) {
        return members.findByAssociationIdAndMemberId(associationId.value(), memberId.value())
                .flatMap(row -> language(row.getLanguage()));
    }

    @Override
    @Transactional
    public void rememberForMember(AssociationId associationId, MemberId memberId, Language language) {
        Optional<MemberLanguageJpaEntity> stored = members.findByAssociationIdAndMemberId(associationId.value(), memberId.value());
        if (stored.isPresent()) {
            if (!stored.get().getLanguage().equals(language.name())) {
                stored.get().setLanguage(language.name());
                members.save(stored.get());
            }
            return;
        }
        members.save(new MemberLanguageJpaEntity(memberId.value(), associationId.value(), language.name()));
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Language> ofJoinRequest(AssociationId associationId, JoinRequestId joinRequestId) {
        return joinRequests.findByAssociationIdAndJoinRequestId(associationId.value(), joinRequestId.value())
                .flatMap(row -> language(row.getLanguage()));
    }

    @Override
    @Transactional
    public void rememberForJoinRequest(AssociationId associationId, JoinRequestId joinRequestId, Language language) {
        Optional<JoinRequestLanguageJpaEntity> stored =
                joinRequests.findByAssociationIdAndJoinRequestId(associationId.value(), joinRequestId.value());
        if (stored.isPresent()) {
            if (!stored.get().getLanguage().equals(language.name())) {
                stored.get().setLanguage(language.name());
                joinRequests.save(stored.get());
            }
            return;
        }
        joinRequests.save(new JoinRequestLanguageJpaEntity(joinRequestId.value(), associationId.value(), language.name()));
    }

    private static Optional<Language> language(String stored) {
        for (Language language : Language.values()) {
            if (language.name().equals(stored)) {
                return Optional.of(language);
            }
        }
        return Optional.empty();
    }
}
