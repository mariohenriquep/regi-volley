-- The language each person last used in the app (issue #117), so their emails are written in it. A contact preference kept
-- beside the member and the join request, not in them. Scoped by association like every business table (architecture.md
-- section 8): the member's row is tied to its tenant by the composite key; a join request has no (association_id, id) key, so its
-- row names both and the adapter reads by both. Rows go with their member or request.

CREATE TABLE member_language (
    member_id      uuid       PRIMARY KEY,
    association_id uuid       NOT NULL,
    language       varchar(2) NOT NULL,
    FOREIGN KEY (association_id, member_id) REFERENCES members (association_id, id) ON DELETE CASCADE,
    CONSTRAINT ck_member_language_language CHECK (language IN ('EN', 'PT'))
);

CREATE TABLE join_request_language (
    join_request_id uuid       PRIMARY KEY REFERENCES join_requests (id) ON DELETE CASCADE,
    association_id  uuid       NOT NULL REFERENCES associations (id),
    language        varchar(2) NOT NULL,
    CONSTRAINT ck_join_request_language_language CHECK (language IN ('EN', 'PT'))
);
