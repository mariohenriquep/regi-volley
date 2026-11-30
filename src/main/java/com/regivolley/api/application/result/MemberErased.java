package com.regivolley.api.application.result;

import com.regivolley.api.domain.model.entity.Member;

/**
 * Outcome of an erasure: the stored, anonymised member, and whether the sign-in side (membership, and the account when it was the
 * only one) is gone too. False means that step failed this time; the member is erased either way and running the erasure again
 * finishes it.
 */
public record MemberErased(Member member, boolean credentialsErased) {
}
