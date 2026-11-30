package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.RescheduleSessionCommand;
import com.regivolley.api.domain.model.entity.Session;

/** Moves one session to another time; its bookings stay and the booked members are told. */
public interface RescheduleSessionUseCase extends UseCase<RescheduleSessionCommand, Session> {
}
