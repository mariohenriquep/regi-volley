package com.regivolley.api.infrastructure.web.controller;

import com.regivolley.api.application.usecase.ListPublicEventsUseCase;
import com.regivolley.api.infrastructure.web.dto.PlausibleDate;
import com.regivolley.api.infrastructure.web.dto.PublicEventResponse;
import com.regivolley.api.infrastructure.web.mapper.EventWebMapper;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/**
 * The public list of events of every association (US-26), open to anyone with or without an account. Filters: Lisbon days
 * {@code from} and {@code to} (from today, 90 days, when absent), a {@code district} code and an {@code association} short name.
 */
@RestController
@RequestMapping("/api/v1/public/events")
public class PublicEventController {

    private final ListPublicEventsUseCase listPublicEvents;

    public PublicEventController(ListPublicEventsUseCase listPublicEvents) {
        this.listPublicEvents = listPublicEvents;
    }

    @GetMapping
    public List<PublicEventResponse> list(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) @PlausibleDate LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) @PlausibleDate LocalDate to,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) String association) {
        return EventWebMapper.toPublicResponses(listPublicEvents.execute(EventWebMapper.publicQuery(from, to, district, association)));
    }
}
