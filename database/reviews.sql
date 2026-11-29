
CREATE TABLE IF NOT EXISTS elite_reviews (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    customer_id BIGINT NOT NULL
        REFERENCES elite_customers(id),

    lead_id BIGINT NOT NULL UNIQUE
        REFERENCES elite_leads(id),

    rating INTEGER NOT NULL
        CHECK (rating BETWEEN 1 AND 5),

    comment TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS elite_reviews_rating_idx
ON elite_reviews(rating);

CREATE OR REPLACE VIEW elite_review_stats AS

SELECT
    COUNT(*) AS total_reviews,

    ROUND(AVG(rating), 2) AS average_rating,

    COUNT(*) FILTER (
        WHERE rating >= 4
    ) AS positive_reviews,

    COUNT(*) FILTER (
        WHERE rating <= 2
    ) AS negative_reviews

FROM elite_reviews;
