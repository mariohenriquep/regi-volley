package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.ListPublicEventsQuery;
import com.regivolley.api.application.result.PublicEvent;

import java.util.List;

/** US-26: a visitor looks for events by district and date, across every association. */
public interface ListPublicEventsUseCase extends UseCase<ListPublicEventsQuery, List<PublicEvent>> {
}
