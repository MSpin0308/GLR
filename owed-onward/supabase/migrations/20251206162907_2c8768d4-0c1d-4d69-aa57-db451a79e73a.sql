-- Create function: get_debtor_latest_snapshot(p_debtor_id uuid)
-- Returns best current info for a debtor across all their cases
CREATE OR REPLACE FUNCTION public.get_debtor_latest_snapshot(
  p_debtor_id uuid
)
RETURNS TABLE (
  debtor_id uuid,
  case_id uuid,
  best_phone jsonb,
  best_email jsonb,
  best_address jsonb,
  best_employment jsonb,
  best_property jsonb,
  best_banking jsonb,
  contactability_score numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
WITH
filtered_leads AS (
  SELECT dil.*
  FROM debtor_intelligence_leads dil
  JOIN cases c ON c.id = dil.case_id
  WHERE c.debtor_master_id = p_debtor_id
),

-- Phones
phones_ranked AS (
  SELECT
    p_debtor_id AS debtor_id,
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        COALESCE((data->>'is_current')::boolean, false) DESC,
        COALESCE((data->>'is_connected')::boolean, false) DESC,
        CASE UPPER(data->>'phone_type')
          WHEN 'MOBILE' THEN 2
          WHEN 'LANDLINE' THEN 1
          ELSE 0
        END DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'phone'
),
best_phone AS (
  SELECT debtor_id, data AS best_phone
  FROM phones_ranked
  WHERE rn = 1
),

-- Emails
emails_ranked AS (
  SELECT
    p_debtor_id AS debtor_id,
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        COALESCE((data->>'is_current')::boolean, false) DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'email'
),
best_email AS (
  SELECT debtor_id, data AS best_email
  FROM emails_ranked
  WHERE rn = 1
),

-- Addresses
addresses_ranked AS (
  SELECT
    p_debtor_id AS debtor_id,
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        COALESCE((data->>'is_current')::boolean, false) DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'address'
),
best_address AS (
  SELECT debtor_id, data AS best_address
  FROM addresses_ranked
  WHERE rn = 1
),

-- Employment
employment_ranked AS (
  SELECT
    p_debtor_id AS debtor_id,
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        COALESCE((data->>'is_current')::boolean, false) DESC,
        COALESCE((data->>'start_date')::date, '1900-01-01'::date) DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'employment'
),
best_employment AS (
  SELECT debtor_id, data AS best_employment
  FROM employment_ranked
  WHERE rn = 1
),

-- Property
properties_ranked AS (
  SELECT
    p_debtor_id AS debtor_id,
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        COALESCE((data->>'equity_estimate')::numeric, 0) DESC,
        COALESCE((data->>'market_value')::numeric, 0) DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'property'
),
best_property AS (
  SELECT debtor_id, data AS best_property
  FROM properties_ranked
  WHERE rn = 1
),

-- Banking
banking_ranked AS (
  SELECT
    p_debtor_id AS debtor_id,
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        CASE (data->>'relationship')
          WHEN 'CONFIRMED' THEN 4
          WHEN 'LIKELY' THEN 3
          WHEN 'POSSIBLE' THEN 2
          ELSE 1
        END DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'bank'
),
best_banking AS (
  SELECT debtor_id, data AS best_banking
  FROM banking_ranked
  WHERE rn = 1
),

-- Contactability score
contactability AS (
  SELECT
    p_debtor_id AS debtor_id,
    LEAST(
      COALESCE(SUM(
        CASE
          WHEN lead_type = 'phone'
            AND COALESCE((data->>'is_current')::boolean, false)
            AND COALESCE((data->>'is_connected')::boolean, false)
            AND UPPER(data->>'phone_type') = 'MOBILE'
          THEN 40
          WHEN lead_type = 'phone'
            AND COALESCE((data->>'is_current')::boolean, false)
            AND COALESCE((data->>'is_connected')::boolean, false)
          THEN 25
          WHEN lead_type = 'phone'
            AND COALESCE((data->>'is_current')::boolean, false)
          THEN 10
          ELSE 0
        END
      ), 0),
      60
    ) AS phone_score,
    LEAST(
      COALESCE(SUM(
        CASE
          WHEN lead_type = 'email'
            AND COALESCE((data->>'is_current')::boolean, false)
          THEN 20
          ELSE 0
        END
      ), 0),
      40
    ) AS email_score
  FROM filtered_leads
  WHERE lead_type IN ('phone', 'email')
),
contactability_total AS (
  SELECT
    debtor_id,
    (phone_score + email_score)::numeric AS contactability_score
  FROM contactability
)

SELECT
  p_debtor_id AS debtor_id,
  NULL::uuid AS case_id,
  bp.best_phone,
  be.best_email,
  ba.best_address,
  bex.best_employment,
  pp.best_property,
  bb.best_banking,
  COALESCE(ct.contactability_score, 0) AS contactability_score
FROM (SELECT 1) AS dummy
LEFT JOIN best_phone bp ON true
LEFT JOIN best_email be ON true
LEFT JOIN best_address ba ON true
LEFT JOIN best_employment bex ON true
LEFT JOIN best_property pp ON true
LEFT JOIN best_banking bb ON true
LEFT JOIN contactability_total ct ON true
LIMIT 1;
$$;

-- Create function: get_case_latest_snapshot_jsonb(p_case_id uuid)
-- Returns best current info for a specific case with JSONB columns
CREATE OR REPLACE FUNCTION public.get_case_latest_snapshot_jsonb(
  p_case_id uuid
)
RETURNS TABLE (
  case_id uuid,
  debtor_master_id uuid,
  best_phone jsonb,
  best_email jsonb,
  best_address jsonb,
  best_employment jsonb,
  best_property jsonb,
  best_banking jsonb,
  contactability_score numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
WITH
case_info AS (
  SELECT id, debtor_master_id FROM cases WHERE id = p_case_id
),

filtered_leads AS (
  SELECT *
  FROM debtor_intelligence_leads
  WHERE case_id = p_case_id
),

-- Phones
phones_ranked AS (
  SELECT
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        COALESCE((data->>'is_current')::boolean, false) DESC,
        COALESCE((data->>'is_connected')::boolean, false) DESC,
        CASE UPPER(data->>'phone_type')
          WHEN 'MOBILE' THEN 2
          WHEN 'LANDLINE' THEN 1
          ELSE 0
        END DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'phone'
),
best_phone AS (
  SELECT data AS best_phone
  FROM phones_ranked
  WHERE rn = 1
),

-- Emails
emails_ranked AS (
  SELECT
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        COALESCE((data->>'is_current')::boolean, false) DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'email'
),
best_email AS (
  SELECT data AS best_email
  FROM emails_ranked
  WHERE rn = 1
),

-- Addresses
addresses_ranked AS (
  SELECT
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        COALESCE((data->>'is_current')::boolean, false) DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'address'
),
best_address AS (
  SELECT data AS best_address
  FROM addresses_ranked
  WHERE rn = 1
),

-- Employment
employment_ranked AS (
  SELECT
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        COALESCE((data->>'is_current')::boolean, false) DESC,
        COALESCE((data->>'start_date')::date, '1900-01-01'::date) DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'employment'
),
best_employment AS (
  SELECT data AS best_employment
  FROM employment_ranked
  WHERE rn = 1
),

-- Property
properties_ranked AS (
  SELECT
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        COALESCE((data->>'equity_estimate')::numeric, 0) DESC,
        COALESCE((data->>'market_value')::numeric, 0) DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'property'
),
best_property AS (
  SELECT data AS best_property
  FROM properties_ranked
  WHERE rn = 1
),

-- Banking
banking_ranked AS (
  SELECT
    data,
    ROW_NUMBER() OVER (
      ORDER BY
        CASE (data->>'relationship')
          WHEN 'CONFIRMED' THEN 4
          WHEN 'LIKELY' THEN 3
          WHEN 'POSSIBLE' THEN 2
          ELSE 1
        END DESC,
        COALESCE((data->>'last_seen')::timestamp, created_at) DESC,
        COALESCE(confidence_score, 0) DESC
    ) AS rn
  FROM filtered_leads
  WHERE lead_type = 'bank'
),
best_banking AS (
  SELECT data AS best_banking
  FROM banking_ranked
  WHERE rn = 1
),

-- Contactability score
contactability AS (
  SELECT
    LEAST(
      COALESCE(SUM(
        CASE
          WHEN lead_type = 'phone'
            AND COALESCE((data->>'is_current')::boolean, false)
            AND COALESCE((data->>'is_connected')::boolean, false)
            AND UPPER(data->>'phone_type') = 'MOBILE'
          THEN 40
          WHEN lead_type = 'phone'
            AND COALESCE((data->>'is_current')::boolean, false)
            AND COALESCE((data->>'is_connected')::boolean, false)
          THEN 25
          WHEN lead_type = 'phone'
            AND COALESCE((data->>'is_current')::boolean, false)
          THEN 10
          ELSE 0
        END
      ), 0),
      60
    ) AS phone_score,
    LEAST(
      COALESCE(SUM(
        CASE
          WHEN lead_type = 'email'
            AND COALESCE((data->>'is_current')::boolean, false)
          THEN 20
          ELSE 0
        END
      ), 0),
      40
    ) AS email_score
  FROM filtered_leads
  WHERE lead_type IN ('phone', 'email')
),
contactability_total AS (
  SELECT (phone_score + email_score)::numeric AS contactability_score
  FROM contactability
)

SELECT
  ci.id AS case_id,
  ci.debtor_master_id,
  bp.best_phone,
  be.best_email,
  ba.best_address,
  bex.best_employment,
  pp.best_property,
  bb.best_banking,
  COALESCE(ct.contactability_score, 0) AS contactability_score
FROM case_info ci
LEFT JOIN best_phone bp ON true
LEFT JOIN best_email be ON true
LEFT JOIN best_address ba ON true
LEFT JOIN best_employment bex ON true
LEFT JOIN best_property pp ON true
LEFT JOIN best_banking bb ON true
LEFT JOIN contactability_total ct ON true
LIMIT 1;
$$;