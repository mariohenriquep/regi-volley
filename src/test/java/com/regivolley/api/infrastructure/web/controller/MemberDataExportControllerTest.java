package com.regivolley.api.infrastructure.web.controller;

import com.regivolley.api.application.command.MyDataExportQuery;
import com.regivolley.api.application.result.MemberDataExport;
import com.regivolley.api.application.result.MemberDataExport.LevelMove;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** RGPD access over HTTP: the caller's own data as a JSON file to save, never cached. */
class MemberDataExportControllerTest extends AbstractControllerWebTest {

    private static final Instant NOW = Instant.parse("2026-11-30T10:00:00Z");

    @Test
    void downloadsTheCallersOwnDataAsAJsonAttachment() throws Exception {
        // Arrange
        when(exportMyDataUseCase.execute(any())).thenReturn(new MemberDataExport(NOW, "Club", member, "Beginner",
                List.of(new LevelMove("Beginner", "Intermediate", NOW)), List.of(), List.of()));

        // Act
        var result = authenticated(HttpMethod.GET, "/api/v1/me/data-export");

        // Assert
        result.andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"regivolley-my-data.json\""))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, org.hamcrest.Matchers.containsString("no-store")))
                .andExpect(jsonPath("$.association").value("Club"))
                .andExpect(jsonPath("$.profile.memberId").value(member.id().value().toString()))
                .andExpect(jsonPath("$.profile.email").value(member.email().value()))
                .andExpect(jsonPath("$.consent.policyVersion").value(member.consent().orElseThrow().policyVersion()))
                .andExpect(jsonPath("$.level").value("Beginner"))
                .andExpect(jsonPath("$.levelHistory[0].to").value("Intermediate"))
                .andExpect(jsonPath("$.subscriptions").isEmpty())
                .andExpect(jsonPath("$.bookings").isEmpty());
        ArgumentCaptor<MyDataExportQuery> query = ArgumentCaptor.forClass(MyDataExportQuery.class);
        verify(exportMyDataUseCase).execute(query.capture());
        assertThat(query.getValue().actor()).isEqualTo(expectedActor());
    }
}
