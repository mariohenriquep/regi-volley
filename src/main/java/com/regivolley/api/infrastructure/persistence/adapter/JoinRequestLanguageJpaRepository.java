package com.regivolley.api.infrastructure.persistence.adapter;

import com.regivolley.api.infrastructure.persistence.entity.JoinRequestLanguageJpaEntity;
import org.springframework.data.repository.Repository;

import java.util.Optional;
import java.util.UUID;

/** Spring Data access to {@code join_request_language}. Every read carries the association. */
interface JoinRequestLanguageJpaRepository extends Repository<JoinRequestLanguageJpaEntity, UUID> {

    Optional<JoinRequestLanguageJpaEntity> findByAssociationIdAndJoinRequestId(UUID associationId, UUID joinRequestId);

    JoinRequestLanguageJpaEntity save(JoinRequestLanguageJpaEntity entity);
}
