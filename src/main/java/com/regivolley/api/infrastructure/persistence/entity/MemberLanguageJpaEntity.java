package com.regivolley.api.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.UUID;

/**
 * The language a member last used in the app (table {@code member_language}, issue #117). Persistence model only: read and
 * written by {@code LanguagePreferenceStoreAdapter}; never exposed outside {@code infrastructure.persistence}.
 */
@Entity
@Table(name = "member_language")
public class MemberLanguageJpaEntity {

    @Id
    @Column(name = "member_id")
    private UUID memberId;

    @Column(name = "association_id", nullable = false, updatable = false)
    private UUID associationId;

    @Column(name = "language", nullable = false)
    private String language;

    public MemberLanguageJpaEntity() {
    }

    public MemberLanguageJpaEntity(UUID memberId, UUID associationId, String language) {
        this.memberId = memberId;
        this.associationId = associationId;
        this.language = language;
    }

    public UUID getMemberId() {
        return memberId;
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
