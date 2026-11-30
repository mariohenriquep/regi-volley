-- One-off session changes: a session can be moved to another time, and an extra session can be added outside the group's
-- schedule. occurrence_starts_at is the start of the regular occurrence a session stands for (its own start unless it was
-- moved), or NULL for an extra session. Generation reads it, so a moved occurrence is never generated again (RN-01).

ALTER TABLE sessions ADD COLUMN occurrence_starts_at timestamptz;

UPDATE sessions SET occurrence_starts_at = starts_at;

-- Concurrent generation can never create a moved occurrence twice either (NULLs, the extra sessions, are distinct).
ALTER TABLE sessions
    ADD CONSTRAINT uq_sessions_group_occurrence UNIQUE (association_id, training_group_id, occurrence_starts_at);
