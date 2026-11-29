
CREATE OR REPLACE FUNCTION elite_get_analytics(
    p_from TIMESTAMPTZ,
    p_to TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE SQL
STABLE
AS $$
WITH period_leads AS (
    SELECT *
    FROM elite_leads
    WHERE created_at >= p_from
      AND created_at < p_to
),

period_payments AS (
    SELECT *
    FROM elite_payments
    WHERE status = 'paid'
      AND paid_at >= p_from
      AND paid_at < p_to
),

period_reviews AS (
    SELECT *
    FROM elite_reviews
    WHERE created_at >= p_from
      AND created_at < p_to
),

period_bookings AS (
    SELECT *
    FROM elite_bookings
    WHERE start_at >= p_from
      AND start_at < p_to
),

paid_orders AS (
    SELECT
        lead_id,
        SUM(amount) AS total
    FROM period_payments
    GROUP BY lead_id
),

service_stats AS (
    SELECT
        COALESCE(
            NULLIF(service, ''),
            'Не указана'
        ) AS service,

        COUNT(*) AS total

    FROM period_leads
    GROUP BY 1
),

daily_revenue AS (
    SELECT
        (
            paid_at AT TIME ZONE
            'Asia/Novosibirsk'
        )::date AS day,

        SUM(amount) AS revenue

    FROM period_payments
    GROUP BY 1
),

returning_customers AS (
    SELECT DISTINCT l.customer_id

    FROM period_payments p

    JOIN elite_leads l
        ON l.id = p.lead_id

    WHERE EXISTS (
        SELECT 1

        FROM elite_payments old_p

        JOIN elite_leads old_l
            ON old_l.id = old_p.lead_id

        WHERE old_l.customer_id = l.customer_id

          AND old_p.lead_id <> p.lead_id

          AND old_p.status = 'paid'

          AND old_p.paid_at < p_from
    )
)

SELECT jsonb_build_object(

    'period_from', p_from,
    'period_to', p_to,

    'revenue',
    COALESCE(
        (SELECT SUM(amount)
         FROM period_payments),
        0
    ),

    'total_leads',
    (SELECT COUNT(*) FROM period_leads),

    'paid_orders',
    (SELECT COUNT(*) FROM paid_orders),

    'converted_leads',
    (
        SELECT COUNT(*)
        FROM period_leads l
        WHERE EXISTS (
            SELECT 1
            FROM elite_payments p
            WHERE p.lead_id = l.id
              AND p.status = 'paid'
              AND p.paid_at < p_to
        )
    ),

    'average_check',
    COALESCE(
        (SELECT ROUND(AVG(total), 2)
         FROM paid_orders),
        0
    ),

    'conversion_rate',
    COALESCE(
        ROUND(
            100.0 *
            (
                SELECT COUNT(*)
                FROM period_leads l
                WHERE EXISTS (
                    SELECT 1
                    FROM elite_payments p
                    WHERE p.lead_id = l.id
                      AND p.status = 'paid'
                      AND p.paid_at < p_to
                )
            )
            /
            NULLIF(
                (SELECT COUNT(*)
                 FROM period_leads),
                0
            ),
            2
        ),
        0
    ),

    'new_customers',
    (
        SELECT COUNT(*)
        FROM elite_customers
        WHERE created_at >= p_from
          AND created_at < p_to
    ),

    'returning_customers',
    (
        SELECT COUNT(*)
        FROM returning_customers
    ),

    'total_bookings',
    (
        SELECT COUNT(*)
        FROM period_bookings
    ),

    'cancelled_bookings',
    (
        SELECT COUNT(*)
        FROM period_bookings
        WHERE status = 'cancelled'
    ),

    'average_rating',
    (
        SELECT ROUND(AVG(rating), 2)
        FROM period_reviews
    ),

    'total_reviews',
    (
        SELECT COUNT(*)
        FROM period_reviews
    ),

    'negative_reviews',
    (
        SELECT COUNT(*)
        FROM period_reviews
        WHERE rating <= 2
    ),

    'notifications_sent',
    (
        SELECT COUNT(*)
        FROM elite_notifications
        WHERE status = 'sent'
          AND sent_at >= p_from
          AND sent_at < p_to
    ),

    'services',
    COALESCE(
        (
            SELECT jsonb_agg(
                to_jsonb(s)
                ORDER BY s.total DESC
            )
            FROM service_stats s
        ),
        '[]'::jsonb
    ),

    'daily_revenue',
    COALESCE(
        (
            SELECT jsonb_agg(
                to_jsonb(d)
                ORDER BY d.day
            )
            FROM daily_revenue d
        ),
        '[]'::jsonb
    )
);
$$;