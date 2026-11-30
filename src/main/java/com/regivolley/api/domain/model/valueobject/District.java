package com.regivolley.api.domain.model.valueobject;

import com.regivolley.api.domain.shared.ValueObject;

/**
 * Where in Portugal an event takes place, so a visitor can look for events near them (US-26): the 18 districts of the mainland
 * and the two autonomous regions. The constant is what the API and the database carry; {@link #displayName()} is the name in
 * Portuguese, as a visitor knows it.
 */
public enum District implements ValueObject {
    AVEIRO("Aveiro"),
    BEJA("Beja"),
    BRAGA("Braga"),
    BRAGANCA("Bragança"),
    CASTELO_BRANCO("Castelo Branco"),
    COIMBRA("Coimbra"),
    EVORA("Évora"),
    FARO("Faro"),
    GUARDA("Guarda"),
    LEIRIA("Leiria"),
    LISBOA("Lisboa"),
    PORTALEGRE("Portalegre"),
    PORTO("Porto"),
    SANTAREM("Santarém"),
    SETUBAL("Setúbal"),
    VIANA_DO_CASTELO("Viana do Castelo"),
    VILA_REAL("Vila Real"),
    VISEU("Viseu"),
    ACORES("Açores"),
    MADEIRA("Madeira");

    private final String displayName;

    District(String displayName) {
        this.displayName = displayName;
    }

    public String displayName() {
        return displayName;
    }
}
