package com.regivolley.api.infrastructure.persistence.adapter;

import com.regivolley.api.infrastructure.persistence.entity.EventJpaEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Spring Data access to events. Every query carries the association, except the public listing (US-26). */
interface EventJpaRepository extends JpaRepository<EventJpaEntity, UUID> {

    Optional<EventJpaEntity> findByIdAndAssociationId(UUID id, UUID associationId);

    /** Same row as {@code findByIdAndAssociationId}, but locked for update. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<EventJpaEntity> findForUpdateByIdAndAssociationId(UUID id, UUID associationId);

    List<EventJpaEntity> findAllByAssociationIdOrderByStartsAtAscIdAsc(UUID associationId);

    @Query("""
            select e from EventJpaEntity e
            where e.endsAt > :endsAfter and e.startsAt < :startsBefore
              and (:district is null or e.district = :district)
              and (:associationId is null or e.associationId = :associationId)
            order by e.startsAt asc, e.id asc""")
    List<EventJpaEntity> findListed(@Param("endsAfter") Instant endsAfter, @Param("startsBefore") Instant startsBefore,
                                    @Param("district") String district, @Param("associationId") UUID associationId,
                                    Pageable page);
}
