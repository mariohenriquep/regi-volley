package com.regivolley.api.infrastructure.security;

import com.regivolley.api.infrastructure.web.dto.ApiError;
import com.regivolley.api.infrastructure.web.mapper.ApiMessageWebMapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Writes an {@link ApiError} straight to the response, for the errors raised inside the filter chain (401, 403, 411, 413),
 * which never reach the {@code @RestControllerAdvice}. Same body shape as every other error, and the same language: the message
 * follows the request's {@code Accept-Language} ({@link ApiMessageWebMapper}; the request is bound by Spring's
 * {@code RequestContextFilter}, which runs before the security chain).
 */
class ApiErrorWriter {

    private final ObjectMapper mapper;

    ApiErrorWriter(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    void write(HttpServletResponse response, int status, ApiError body) throws IOException {
        if (response.isCommitted()) {
            return;
        }
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(mapper.writeValueAsString(ApiMessageWebMapper.localize(body, acceptLanguage())));
    }

    private static String acceptLanguage() {
        return RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes
                ? attributes.getRequest().getHeader(HttpHeaders.ACCEPT_LANGUAGE)
                : null;
    }
}
