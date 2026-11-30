package com.regivolley.api.domain.model.valueobject;

import com.regivolley.api.domain.shared.ValueObject;

/** A published event is listed; a cancelled one stays listed until it would have ended, marked as cancelled, so nobody turns up. */
public enum EventStatus implements ValueObject {
    PUBLISHED,
    CANCELLED
}
