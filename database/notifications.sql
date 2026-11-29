
BEGIN;

CREATE TABLE IF NOT EXISTS elite_notifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    customer_id BIGINT NOT NULL
        REFERENCES elite_customers(id),

    booking_id BIGINT
        REFERENCES elite_bookings(id),

    lead_id BIGINT
        REFERENCES elite_leads(id),

    notification_type TEXT NOT NULL
        CHECK (notification_type IN (
            'reminder_24h',
            'reminder_2h',
            'review_request',
            'reactivation',
            'negative_review'
        )),

    dedup_key TEXT NOT NULL UNIQUE,

    chat_id TEXT NOT NULL,

    message TEXT NOT NULL,

    scheduled_at TIMESTAMPTZ NOT NULL,

    expires_at TIMESTAMPTZ,

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'processing',
            'sent',
            'failed',
            'cancelled'
        )),

    attempts INTEGER NOT NULL DEFAULT 0,

    max_attempts INTEGER NOT NULL DEFAULT 3,

    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    locked_at TIMESTAMPTZ,

    sent_at TIMESTAMPTZ,

    last_error TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS elite_notifications_queue_idx
ON elite_notifications(status, next_attempt_at, scheduled_at);

ALTER TABLE elite_customers
ADD COLUMN IF NOT EXISTS marketing_consent
BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE elite_customers
ADD COLUMN IF NOT EXISTS marketing_consent_at
TIMESTAMPTZ;

ALTER TABLE elite_leads
ADD COLUMN IF NOT EXISTS completed_at
TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION elite_set_completed_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status IN ('completed', 'paid')
       AND NEW.completed_at IS NULL THEN

        NEW.completed_at := NOW();

    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS elite_completed_at_trigger
ON elite_leads;

CREATE TRIGGER elite_completed_at_trigger
BEFORE INSERT OR UPDATE OF status
ON elite_leads
FOR EACH ROW
EXECUTE FUNCTION elite_set_completed_at();

COMMIT;
