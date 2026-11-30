package com.regivolley.api.infrastructure.web.controller;

import com.regivolley.api.application.command.MyProfileQuery;
import com.regivolley.api.application.command.UpdateMyProfileCommand;
import com.regivolley.api.domain.exception.InvalidFieldException;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.PhoneNumber;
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

/** A member reads and corrects their own contact details over HTTP; the member always comes from the token. */
class MemberProfileControllerTest extends AbstractControllerWebTest {

    @Test
    void showsTheCallersNameEmailAndPhone() throws Exception {
        // Arrange
        when(getMyProfileUseCase.execute(any())).thenReturn(member);

        // Act
        var result = authenticated(HttpMethod.GET, "/api/v1/me/profile");

        // Assert
        result.andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value(member.name()))
                .andExpect(jsonPath("$.email").value(member.email().value()))
                .andExpect(jsonPath("$.phone").value(member.phone().map(PhoneNumber::value).orElseThrow()));
        ArgumentCaptor<MyProfileQuery> query = ArgumentCaptor.forClass(MyProfileQuery.class);
        verify(getMyProfileUseCase).execute(query.capture());
        assertThat(query.getValue().actor()).isEqualTo(expectedActor());
    }

    @Test
    void savesTheNewNameAndPhoneForTheCaller() throws Exception {
        // Arrange
        Member changed = member.changeContact("Ana Maria Silva", PhoneNumber.of("934567890"));
        when(updateMyProfileUseCase.execute(any())).thenReturn(changed);

        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/me/profile", "{\"name\":\"Ana Maria Silva\",\"phone\":\"934 567 890\"}");

        // Assert
        result.andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Ana Maria Silva"))
                .andExpect(jsonPath("$.phone").value("934567890"));
        ArgumentCaptor<UpdateMyProfileCommand> command = ArgumentCaptor.forClass(UpdateMyProfileCommand.class);
        verify(updateMyProfileUseCase).execute(command.capture());
        assertThat(command.getValue().actor()).isEqualTo(expectedActor());
        assertThat(command.getValue().name()).isEqualTo("Ana Maria Silva");
        assertThat(command.getValue().phone()).isEqualTo("934 567 890");
    }

    @Test
    void anEmailInTheBodyIsRefusedAsAnUnknownField() throws Exception {
        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/me/profile",
                "{\"name\":\"Ana\",\"phone\":\"912345678\",\"email\":\"other@example.com\"}");

        // Assert
        result.andExpect(status().isBadRequest());
        verifyNoInteractions(updateMyProfileUseCase);
    }

    @Test
    void aBlankNameIsRefusedBeforeTheUseCase() throws Exception {
        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/me/profile", "{\"name\":\" \",\"phone\":\"912345678\"}");

        // Assert
        result.andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields[0]").value("name"));
        verifyNoInteractions(updateMyProfileUseCase);
    }

    @Test
    void anInvalidPhoneIs422OnThePhoneField() throws Exception {
        // Arrange
        when(updateMyProfileUseCase.execute(any())).thenThrow(new InvalidFieldException("phone", "The phone number is not valid"));

        // Act
        var result = authenticated(HttpMethod.PUT, "/api/v1/me/profile", "{\"name\":\"Ana\",\"phone\":\"12\"}");

        // Assert
        result.andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("INVALID_FIELD"))
                .andExpect(jsonPath("$.fields[0]").value("phone"));
    }
}
