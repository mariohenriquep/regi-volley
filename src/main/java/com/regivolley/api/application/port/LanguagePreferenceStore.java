package com.regivolley.api.application.port;

import com.regivolley.api.domain.model.valueobject.AssociationId;
import com.regivolley.api.domain.model.valueobject.JoinRequestId;
import com.regivolley.api.domain.model.valueobject.Language;
import com.regivolley.api.domain.model.valueobject.MemberId;

import java.util.Optional;

/**
 * The language each person last used in the app, so their emails can be written in it (issue #117). A contact preference, not
 * business data: kept beside the member and the join request rather than in them, read only to write a mail, and every call names
 * the association (architecture.md section 8). Absent means nobody said: the mail goes in English.
 */
public interface LanguagePreferenceStore {

    Optional<Language> ofMember(AssociationId associationId, MemberId memberId);

    /** Records the member's language; nothing is written when it is already the one stored. */
    void rememberForMember(AssociationId associationId, MemberId memberId, Language language);

    Optional<Language> ofJoinRequest(AssociationId associationId, JoinRequestId joinRequestId);

    void rememberForJoinRequest(AssociationId associationId, JoinRequestId joinRequestId, Language language);
}
