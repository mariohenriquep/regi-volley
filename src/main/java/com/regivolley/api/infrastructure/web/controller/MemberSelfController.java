package com.regivolley.api.infrastructure.web.controller;

import com.regivolley.api.application.usecase.MemberHistoryUseCase;
import com.regivolley.api.application.usecase.MyPlanUseCase;
import com.regivolley.api.infrastructure.security.AuthenticatedActor;
import com.regivolley.api.infrastructure.security.CurrentActor;
import com.regivolley.api.infrastructure.web.dto.MemberHistoryResponse;
import com.regivolley.api.infrastructure.web.dto.MyPlanResponse;
import com.regivolley.api.infrastructure.web.mapper.BookingWebMapper;
import com.regivolley.api.infrastructure.web.mapper.SubscriptionWebMapper;
import com.regivolley.api.application.usecase.ExportMyDataUseCase;
import com.regivolley.api.application.usecase.GetMyProfileUseCase;
import com.regivolley.api.application.usecase.UpdateMyProfileUseCase;
import com.regivolley.api.infrastructure.web.dto.MemberDataExportResponse;
import com.regivolley.api.infrastructure.web.dto.ProfileRequest;
import com.regivolley.api.infrastructure.web.mapper.MemberDataWebMapper;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import com.regivolley.api.infrastructure.web.dto.ProfileResponse;
import com.regivolley.api.infrastructure.web.mapper.ProfileWebMapper;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * What members read about themselves: their plan and balance (US-23), their history (US-18) and their contact details, which they
 * can correct (RGPD rectification). Always the caller's own data: there is no id in these paths.
 */
@RestController
@RequestMapping("/api/v1/me")
public class MemberSelfController {

    private final MyPlanUseCase myPlan;
    private final MemberHistoryUseCase memberHistory;
    private final GetMyProfileUseCase getMyProfile;
    private final UpdateMyProfileUseCase updateMyProfile;
    private final ExportMyDataUseCase exportMyData;

    public MemberSelfController(MyPlanUseCase myPlan, MemberHistoryUseCase memberHistory, GetMyProfileUseCase getMyProfile,
                                UpdateMyProfileUseCase updateMyProfile, ExportMyDataUseCase exportMyData) {
        this.myPlan = myPlan;
        this.memberHistory = memberHistory;
        this.getMyProfile = getMyProfile;
        this.updateMyProfile = updateMyProfile;
        this.exportMyData = exportMyData;
    }

    /** RGPD access and portability: everything held about the caller, as a JSON file to save. */
    @GetMapping("/data-export")
    public ResponseEntity<MemberDataExportResponse> dataExport(@CurrentActor AuthenticatedActor caller) {
        MemberDataExportResponse body = MemberDataWebMapper.toResponse(exportMyData.execute(MemberDataWebMapper.exportQuery(caller.actor())));
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(MemberDataWebMapper.EXPORT_FILE_NAME).build().toString())
                .body(body);
    }

    @GetMapping("/profile")
    public ProfileResponse profile(@CurrentActor AuthenticatedActor caller) {
        return ProfileWebMapper.toResponse(getMyProfile.execute(ProfileWebMapper.query(caller.actor())));
    }

    @PutMapping("/profile")
    public ProfileResponse updateProfile(@CurrentActor AuthenticatedActor caller, @Valid @RequestBody ProfileRequest body) {
        return ProfileWebMapper.toResponse(updateMyProfile.execute(ProfileWebMapper.command(caller.actor(), body)));
    }

    @GetMapping("/plan")
    public MyPlanResponse plan(@CurrentActor AuthenticatedActor caller) {
        return SubscriptionWebMapper.toResponse(myPlan.execute(SubscriptionWebMapper.myPlanQuery(caller.actor())));
    }

    @GetMapping("/history")
    public MemberHistoryResponse history(@CurrentActor AuthenticatedActor caller) {
        return BookingWebMapper.toResponse(memberHistory.execute(BookingWebMapper.historyQuery(caller.actor())));
    }
}
