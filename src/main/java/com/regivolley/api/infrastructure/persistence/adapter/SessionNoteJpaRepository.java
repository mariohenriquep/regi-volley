package com.regivolley.api.infrastructure.persistence.adapter;

import com.regivolley.api.infrastructure.persistence.entity.SessionNoteJpaEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

/** Spring Data access to session notes. Every query carries the association. */
interface SessionNoteJpaRepository extends JpaRepository<SessionNoteJpaEntity, UUID> {

    Optional<SessionNoteJpaEntity> findBySessionIdAndAssociationId(UUID sessionId, UUID associationId);

    /** Same row as {@code findBySessionIdAndAssociationId}, but locked for update. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<SessionNoteJpaEntity> findForUpdateBySessionIdAndAssociationId(UUID sessionId, UUID associationId);

    @Modifying
    @Query("delete from SessionNoteJpaEntity n where n.sessionId = :sessionId and n.associationId = :associationId")
    int deleteBySessionAndAssociation(@Param("sessionId") UUID sessionId, @Param("associationId") UUID associationId);
}
