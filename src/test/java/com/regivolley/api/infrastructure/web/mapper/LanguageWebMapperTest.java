package com.regivolley.api.infrastructure.web.mapper;

import com.regivolley.api.domain.model.valueobject.Language;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import static org.assertj.core.api.Assertions.assertThat;

/** Issue #117: the request's {@code Accept-Language} as the language a person's emails are written in. */
class LanguageWebMapperTest {

    @AfterEach
    void clearRequest() {
        RequestContextHolder.resetRequestAttributes();
    }

    @ParameterizedTest
    @CsvSource(nullValues = "NULL", value = {
            "pt-PT, PT", "pt, PT", "'pt-BR,pt;q=0.9', PT", "'en-GB,en;q=0.9,pt;q=0.8', EN", "en, EN", "fr-FR, EN", "'', EN", "NULL, EN"})
    void portugueseOnlyWhenTheRequestPrefersIt(String header, Language expected) {
        // Arrange / Act
        Language language = LanguageWebMapper.toDomain(header);

        // Assert
        assertThat(language).isEqualTo(expected);
    }

    @Test
    void readsTheHeaderOfTheRequestOnThisThread() {
        // Arrange
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Accept-Language", "pt-PT");
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));

        // Act
        Language language = LanguageWebMapper.ofCurrentRequest();

        // Assert
        assertThat(language).isEqualTo(Language.PT);
    }

    @Test
    void outsideARequestTheLanguageIsEnglish() {
        // Arrange
        RequestContextHolder.resetRequestAttributes();

        // Act
        Language language = LanguageWebMapper.ofCurrentRequest();

        // Assert
        assertThat(language).isEqualTo(Language.EN);
    }
}
