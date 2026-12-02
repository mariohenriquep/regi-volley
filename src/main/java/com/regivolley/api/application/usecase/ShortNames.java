package com.regivolley.api.application.usecase;

import java.util.Locale;

/**
 * How a member is named to the other members (issue #124): the first name and the initial of the last one ("Ana Sofia Silva" is
 * "Ana S."), so the people coming to a session recognise each other without the list publishing everyone's full name. A one-word
 * name is shown as it is.
 */
final class ShortNames {

    private ShortNames() {
    }

    static String of(String fullName) {
        String[] parts = fullName.trim().split("\\s+");
        if (parts.length < 2) {
            return parts[0];
        }
        String last = parts[parts.length - 1];
        return parts[0] + " " + last.substring(0, last.offsetByCodePoints(0, 1)).toUpperCase(Locale.ROOT) + ".";
    }
}
