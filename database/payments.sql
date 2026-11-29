
BEGIN;

CREATE TABLE IF NOT EXISTS elite_payments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    lead_id BIGINT NOT NULL
        REFERENCES elite_leads(id),

    amount NUMERIC(12,2) NOT NULL
        CHECK (amount > 0),

    payment_method TEXT NOT NULL
        CHECK (payment_method IN (
            'cash',
            'card',
            'transfer'
        )),

    status TEXT NOT NULL DEFAULT 'paid'
        CHECK (status IN (
            'pending',
            'paid',
            'refunded'
        )),

    external_reference TEXT UNIQUE,

    paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS elite_payments_date_idx
ON elite_payments(paid_at);

CREATE INDEX IF NOT EXISTS elite_payments_lead_idx
ON elite_payments(lead_id);

COMMIT;