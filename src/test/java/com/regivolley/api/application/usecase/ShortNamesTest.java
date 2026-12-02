package com.regivolley.api.application.usecase;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

/** Issue #124: how a member is named to the other members of a session. */
class ShortNamesTest {

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "Ana Sofia Silva | Ana S.",
            "Bruno Costa | Bruno C.",
            "  Carla   oliveira  | Carla O.",
            "Diogo | Diogo",
            "Élio Ávila | Élio Á."})
    void showsTheFirstNameAndTheInitialOfTheLast(String full, String shortName) {
        // Act
        String shown = ShortNames.of(full);

        // Assert
        assertThat(shown).isEqualTo(shortName);
    }
}
