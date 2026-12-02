package com.regivolley.api.infrastructure.web.mapper;

import com.regivolley.api.domain.model.valueobject.Language;
import org.springframework.http.HttpHeaders;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * The language the current request prefers, read from its {@code Accept-Language} header (issues #115 and #117): Portuguese for
 * {@code pt*}, otherwise English. Outside a request (a background job, a test calling a mapper directly) the header is missing and
 * the answer is English.
 */
public final class LanguageWebMapper {

    private LanguageWebMapper() {
    }

    /** The raw {@code Accept-Language} header of the request on this thread, or {@code null} outside a request. */
    public static String acceptLanguageOfCurrentRequest() {
        return RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes
                ? attributes.getRequest().getHeader(HttpHeaders.ACCEPT_LANGUAGE)
                : null;
    }

    public static Language ofCurrentRequest() {
        return toDomain(acceptLanguageOfCurrentRequest());
    }

    public static Language toDomain(String acceptLanguage) {
        return "pt".equals(ApiMessageWebMapper.language(acceptLanguage)) ? Language.PT : Language.EN;
    }
}
