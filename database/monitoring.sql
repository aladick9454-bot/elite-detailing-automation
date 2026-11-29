
CREATE TABLE IF NOT EXISTS elite_system_errors (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    workflow_name TEXT NOT NULL,

    execution_id TEXT,

    node_name TEXT,

    error_message TEXT NOT NULL,

    severity TEXT NOT NULL DEFAULT 'error'
        CHECK (severity IN (
            'warning',
            'error',
            'critical'
        )),

    resolved BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS elite_errors_date_idx
ON elite_system_errors(created_at DESC);

CREATE INDEX IF NOT EXISTS elite_errors_resolved_idx
ON elite_system_errors(resolved);
CREATE TABLE IF NOT EXISTS elite_rate_limits (
    client_key TEXT PRIMARY KEY,
    request_count INTEGER NOT NULL DEFAULT 1,
    window_start TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION elite_check_rate_limit(
    p_client_key TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_count INTEGER;
BEGIN

    INSERT INTO elite_rate_limits AS limits (
        client_key,
        request_count,
        window_start
    )
    VALUES (
        p_client_key,
        1,
        NOW()
    )

    ON CONFLICT (client_key)
    DO UPDATE SET

        request_count = CASE

            WHEN limits.window_start
                 <= NOW() - INTERVAL '1 minute'
            THEN 1

            ELSE LEAST(
                limits.request_count + 1,
                11
            )

        END,

        window_start = CASE

            WHEN limits.window_start
                 <= NOW() - INTERVAL '1 minute'
            THEN NOW()

            ELSE limits.window_start

        END

    RETURNING request_count INTO v_count;

    RETURN v_count <= 10;

END;
$$;