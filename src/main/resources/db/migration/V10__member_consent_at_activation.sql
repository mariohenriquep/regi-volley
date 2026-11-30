-- #41: a member an administrator adds directly has given no RGPD consent yet; they give it themselves when they activate
-- their account (the administrator never consents on their behalf). Both columns are set together or not at all.

ALTER TABLE members
    ALTER COLUMN consent_given_at DROP NOT NULL,
    ALTER COLUMN consent_policy_version DROP NOT NULL,
    ADD CONSTRAINT ck_members_consent_complete
        CHECK ((consent_given_at IS NULL) = (consent_policy_version IS NULL));
