-- SessionNote aggregate (issue #124): the message the staff of a session leave for the people coming to it, at most one per
-- session. Its own row and version, not a column of sessions, so writing it never races with the bookings for the last seat
-- (architecture.md section 10). Scoped by association like every business table (section 8): the composite key ties the note to a
-- session of the same association, and the note goes with its session. author_id names the member who wrote it last; like
-- sessions.coach_id it carries no foreign key, so it never blocks what happens to a member's row.

CREATE TABLE session_notes (
    session_id     uuid          PRIMARY KEY,
    association_id uuid          NOT NULL,
    text           varchar(1000) NOT NULL,
    author_id      uuid          NOT NULL,
    updated_at     timestamptz   NOT NULL,
    version        bigint        NOT NULL,
    FOREIGN KEY (association_id, session_id) REFERENCES sessions (association_id, id) ON DELETE CASCADE,
    CONSTRAINT ck_session_notes_text CHECK (length(trim(text)) > 0),
    CONSTRAINT ck_session_notes_version CHECK (version >= 0)
);
