package com.regivolley.api.domain.model.valueobject;

import com.regivolley.api.domain.shared.ValueObject;

/**
 * A language the application speaks to people in (issue #106): English and European Portuguese. Which one a person reads is their
 * choice in the app; it decides the language of their emails (issue #117) and is no business rule.
 */
public enum Language implements ValueObject {
    EN,
    PT
}
