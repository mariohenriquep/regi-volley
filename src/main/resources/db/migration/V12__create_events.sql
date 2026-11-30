-- Event aggregate (US-25, US-26): an association's public events. Sign-up is external, so an event carries a registration link
-- or an email address, exactly one. The public list (US-26) reads across associations by time and district, hence its index.

CREATE TABLE events (
    id                 uuid          PRIMARY KEY,
    association_id     uuid          NOT NULL REFERENCES associations (id),
    title              varchar(120)  NOT NULL,
    starts_at          timestamptz   NOT NULL,
    ends_at            timestamptz   NOT NULL,
    location           varchar(200)  NOT NULL,
    district           varchar(30)   NOT NULL,
    description        varchar(2000),
    registration_link  varchar(500),
    registration_email varchar(254),
    status             varchar(20)   NOT NULL,
    version            bigint        NOT NULL,
    CONSTRAINT uq_events_association_id_id UNIQUE (association_id, id),
    CONSTRAINT ck_events_times CHECK (ends_at > starts_at),
    CONSTRAINT ck_events_registration CHECK ((registration_link IS NULL) <> (registration_email IS NULL)),
    CONSTRAINT ck_events_status CHECK (status IN ('PUBLISHED', 'CANCELLED')),
    CONSTRAINT ck_events_district CHECK (district IN ('AVEIRO', 'BEJA', 'BRAGA', 'BRAGANCA', 'CASTELO_BRANCO', 'COIMBRA',
        'EVORA', 'FARO', 'GUARDA', 'LEIRIA', 'LISBOA', 'PORTALEGRE', 'PORTO', 'SANTAREM', 'SETUBAL', 'VIANA_DO_CASTELO',
        'VILA_REAL', 'VISEU', 'ACORES', 'MADEIRA')),
    CONSTRAINT ck_events_version CHECK (version >= 0)
);

CREATE INDEX ix_events_association_starts_at ON events (association_id, starts_at);
CREATE INDEX ix_events_listing ON events (ends_at, starts_at, district);
