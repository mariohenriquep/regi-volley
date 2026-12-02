package com.regivolley.api.infrastructure.persistence.adapter;

import com.regivolley.api.infrastructure.persistence.entity.MemberLanguageJpaEntity;
import org.springframework.data.repository.Repository;

import java.util.Optional;
import java.util.UUID;

/** Spring Data access to {@code member_language}. Every read carries the association. */
interface MemberLanguageJpaRepository extends Repository<MemberLanguageJpaEntity, UUID> {

    Optional<MemberLanguageJpaEntity> findByAssociationIdAndMemberId(UUID associationId, UUID memberId);

    MemberLanguageJpaEntity save(MemberLanguageJpaEntity entity);
}
