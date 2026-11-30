package com.regivolley.api.infrastructure.web.controller;

import com.regivolley.api.application.command.GetAssociationSettingsQuery;
import com.regivolley.api.application.command.UpdateAssociationSettingsCommand;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.model.entity.Association;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpMethod;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** US-01, RN-01, RN-03, RN-10, RN-11 over HTTP: the caller's own association, its details and rules. */
class AssociationControllerTest extends AbstractControllerWebTest {

    private static final String BODY = "{\"name\":\"Lisbon Spikers\",\"nif\":\"\",\"locality\":\"Lisboa\",\"contactEmail\":\"info@spikers.example\","
            + "\"bookingWindowDays\":10,\"freeCancellationHours\":12,\"noShowLimit\":4,\"sessionGenerationWeeks\":6}";

    @Test
    void readingAnswersTheDetailsAndRulesOfTheCallersAssociation() throws Exception {
        // Arrange
        when(getAssociationSettingsUseCase.execute(any())).thenReturn(association);

        // Act
        var result = authenticated(HttpMethod.GET, "/api/v1/association");

        // Assert
        result.andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(association.id().value().toString()))
                .andExpect(jsonPath("$.name").value(association.name()))
                .andExpect(jsonPath("$.shortName").value(association.shortName().value()))
                .andExpect(jsonPath("$.locality").value(association.locality()))
                .andExpect(jsonPath("$.contactEmail").value(association.contactEmail().value()))
                .andExpect(jsonPath("$.bookingWindowDays").value(7))
                .andExpect(jsonPath("$.freeCancellationHours").value(6))
                .andExpect(jsonPath("$.noShowLimit").value(3))
                .andExpect(jsonPath("$.sessionGenerationWeeks").value(4));
        ArgumentCaptor<GetAssociationSettingsQuery> query = ArgumentCaptor.forClass(GetAssociationSettingsQuery.class);
        verify(getAssociationSettingsUseCase).execute(query.capture());
        assertThat(query.getValue().actor()).isEqualTo(expectedActor());
    }

    @Test
    void updatingPassesEveryValueWithTheCallersActorAndAnswersTheNewSettings() throws Exception {
        // Arrange
        Association changed = association.updateDetails("Lisbon Spikers", null, "Lisboa", "info@spikers.example").changeRules(10, 12, 4, 6);
        when(updateAssociationSettingsUseCase.execute(any())).thenReturn(changed);

        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/association", BODY);

        // Assert
        result.andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Lisbon Spikers"))
                .andExpect(jsonPath("$.nif").doesNotExist())
                .andExpect(jsonPath("$.bookingWindowDays").value(10))
                .andExpect(jsonPath("$.sessionGenerationWeeks").value(6));
        ArgumentCaptor<UpdateAssociationSettingsCommand> command = ArgumentCaptor.forClass(UpdateAssociationSettingsCommand.class);
        verify(updateAssociationSettingsUseCase).execute(command.capture());
        assertThat(command.getValue().actor()).isEqualTo(expectedActor());
        assertThat(command.getValue().name()).isEqualTo("Lisbon Spikers");
        assertThat(command.getValue().contactEmail()).isEqualTo("info@spikers.example");
        assertThat(command.getValue().bookingWindowDays()).isEqualTo(10);
        assertThat(command.getValue().freeCancellationHours()).isEqualTo(12);
        assertThat(command.getValue().noShowLimit()).isEqualTo(4);
        assertThat(command.getValue().sessionGenerationWeeks()).isEqualTo(6);
    }

    @Test
    void aRuleOutsideTheLimitsOrMissingIs400NamingTheFields() throws Exception {
        // Arrange
        String body = "{\"name\":\"X\",\"locality\":\"Y\",\"contactEmail\":\"a@b.co\",\"bookingWindowDays\":61,"
                + "\"freeCancellationHours\":-1,\"noShowLimit\":0}";

        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/association", body);

        // Assert
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields[?(@ == 'bookingWindowDays')]").exists())
                .andExpect(jsonPath("$.fields[?(@ == 'freeCancellationHours')]").exists())
                .andExpect(jsonPath("$.fields[?(@ == 'noShowLimit')]").exists())
                .andExpect(jsonPath("$.fields[?(@ == 'sessionGenerationWeeks')]").exists());
        verifyNoInteractions(updateAssociationSettingsUseCase);
    }

    @Test
    void theShortNameIsNotAcceptedInTheBody() throws Exception {
        // Arrange
        String body = BODY.replace("{", "{\"shortName\":\"taken\",");

        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/association", body);

        // Assert
        result.andExpect(status().isBadRequest());
        verifyNoInteractions(updateAssociationSettingsUseCase);
    }

    @Test
    void aDomainRefusalIs422WithTheFieldAndTheMessage() throws Exception {
        // Arrange
        when(updateAssociationSettingsUseCase.execute(any())).thenThrow(new InvalidFieldException("NIF", "The NIF is not valid"));

        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/association", BODY);

        // Assert
        result.andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("INVALID_FIELD"))
                .andExpect(jsonPath("$.message").value("The NIF is not valid"))
                .andExpect(jsonPath("$.fields[0]").value("NIF"));
    }
}
