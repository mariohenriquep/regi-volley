package com.regivolley.api.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.UUID;

/**
 * The language the person behind a join request used (table {@code join_request_language}, issue #117). Persistence model
 * only: read and written by {@code LanguagePreferenceStoreAdapter}; never exposed outside {@code infrastructure.persistence}.
 */
@Entity
@Table(name = "join_request_language")
public class JoinRequestLanguageJpaEntity {

    @Id
    @Column(name = "join_request_id")
    private UUID joinRequestId;

    @Column(name = "association_id", nullable = false, updatable = false)
    private UUID associationId;

    @Column(name = "language", nullable = false)
    private String language;

    public JoinRequestLanguageJpaEntity() {
    }

    public JoinRequestLanguageJpaEntity(UUID joinRequestId, UUID associationId, String language) {
        this.joinRequestId = joinRequestId;
        this.associationId = associationId;
        this.language = language;
    }

    public UUID getJoinRequestId() {
        return joinRequestId;
    }

    public UUID getAssociationId() {
        return associationId;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }
}
