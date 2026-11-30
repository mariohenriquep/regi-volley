package com.regivolley.api.infrastructure.web.dto;

/** The caller's own contact details. The email is shown but changed elsewhere: it is the sign-in identity. */
public record ProfileResponse(String name, String email, String phone) {

    @Override
    public String toString() {
        return "ProfileResponse[redacted]";
    }
}
