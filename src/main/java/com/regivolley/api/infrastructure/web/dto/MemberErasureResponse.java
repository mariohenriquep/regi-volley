package com.regivolley.api.infrastructure.web.dto;

/**
 * The erased member (placeholders in place of the contact details) and whether their sign-in account is gone too; false means
 * that step failed this time and the erasure should be run again to finish it.
 */
public record MemberErasureResponse(MemberResponse member, boolean credentialsErased) {
}
