package com.regivolley.api.infrastructure.persistence.adapter;

import com.regivolley.api.application.port.LanguagePreferenceStore;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.JoinRequest;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.Language;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.JoinRequestRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import com.regivolley.api.infrastructure.AbstractPostgresIntegrationTest;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.Optional;

import static com.regivolley.api.infrastructure.persistence.adapter.Fixtures.NOW;
import static org.assertj.core.api.Assertions.assertThat;

/** Issue #117: the language a member's or an applicant's emails are written in, kept per association. */
@PersistenceTest
class LanguagePreferenceStoreAdapterTest extends AbstractPostgresIntegrationTest {

    @Autowired
    private LanguagePreferenceStore languages;
    @Autowired
    private AssociationRepository associations;
    @Autowired
    private MemberRepository members;
    @Autowired
    private JoinRequestRepository joinRequests;
    @Autowired
    private EntityManager entityManager;

    private void flushAndClear() {
        entityManager.flush();
        entityManager.clear();
    }

    private Member newMember(Association association) {
        return members.save(Fixtures.member(association, "Ana"));
    }

    @Test
    void aMemberWithNoStoredLanguageHasNone() {
        // Arrange
        Association association = associations.save(Fixtures.association());
        Member ana = newMember(association);

        // Act
        Optional<Language> language = languages.ofMember(association.id(), ana.id());

        // Assert
        assertThat(language).isEmpty();
    }

    @Test
    void aMembersLanguageIsStoredAndThenReplaced() {
        // Arrange
        Association association = associations.save(Fixtures.association());
        Member ana = newMember(association);
        languages.rememberForMember(association.id(), ana.id(), Language.PT);
        flushAndClear();

        // Act
        Optional<Language> first = languages.ofMember(association.id(), ana.id());
        languages.rememberForMember(association.id(), ana.id(), Language.EN);
        flushAndClear();
        Optional<Language> second = languages.ofMember(association.id(), ana.id());

        // Assert
        assertThat(first).contains(Language.PT);
        assertThat(second).contains(Language.EN);
    }

    @Test
    void aJoinRequestsLanguageIsStored() {
        // Arrange
        Association association = associations.save(Fixtures.association());
        JoinRequest request = joinRequests.save(Fixtures.joinRequest(association.id(), "Rita", NOW));

        // Act
        languages.rememberForJoinRequest(association.id(), request.id(), Language.PT);
        flushAndClear();

        // Assert
        assertThat(languages.ofJoinRequest(association.id(), request.id())).contains(Language.PT);
    }

    @Test
    void anotherAssociationCannotReadTheLanguageOfThisOnesMemberOrRequest() {
        // Arrange
        Association mine = associations.save(Fixtures.association());
        Association other = associations.save(Fixtures.association());
        Member ana = newMember(mine);
        JoinRequest request = joinRequests.save(Fixtures.joinRequest(mine.id(), "Rita", NOW));
        languages.rememberForMember(mine.id(), ana.id(), Language.PT);
        languages.rememberForJoinRequest(mine.id(), request.id(), Language.PT);
        flushAndClear();

        // Act
        Optional<Language> member = languages.ofMember(other.id(), ana.id());
        Optional<Language> joinRequest = languages.ofJoinRequest(other.id(), request.id());

        // Assert
        assertThat(member).isEmpty();
        assertThat(joinRequest).isEmpty();
    }
}
