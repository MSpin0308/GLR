
-- =====================================================
-- PHASE 1B: CREATE ENFORCEMENT VIEW & FUNCTION
-- =====================================================

-- 1. Create the debtor_latest_snapshot view for enforcement UI
CREATE OR REPLACE VIEW public.debtor_latest_snapshot AS
WITH 
-- Best current employer (prioritize verified, then highest confidence, most recent)
best_employer AS (
  SELECT DISTINCT ON (case_id)
    case_id,
    data->>'employer_name' as employer_name,
    data->>'employer_address' as employer_address,
    data->>'employer_city' as employer_city,
    data->>'employer_state' as employer_state,
    data->>'employer_zip' as employer_zip,
    data->>'employer_phone' as employer_phone,
    data->>'job_title' as job_title,
    data->>'income' as income,
    data->>'income_frequency' as income_frequency,
    confidence_score as employer_confidence,
    status as employer_status,
    first_seen as employer_first_seen,
    last_seen as employer_last_seen,
    source as employer_source
  FROM public.debtor_intelligence_leads
  WHERE lead_type = 'employment'
    AND (data->>'is_current')::boolean IS NOT FALSE
  ORDER BY case_id,
    CASE WHEN status = 'verified' THEN 0 ELSE 1 END,
    confidence_score DESC NULLS LAST,
    last_seen DESC
),

-- Best current address
best_address AS (
  SELECT DISTINCT ON (case_id)
    case_id,
    data->>'address_line1' as address_line1,
    data->>'address_line2' as address_line2,
    data->>'city' as city,
    data->>'state' as state,
    data->>'zip_code' as zip_code,
    data->>'county' as county,
    data->>'address_type' as address_type,
    data->>'ownership_status' as ownership_status,
    data->>'move_in_date' as move_in_date,
    confidence_score as address_confidence,
    status as address_status,
    first_seen as address_first_seen,
    last_seen as address_last_seen,
    source as address_source
  FROM public.debtor_intelligence_leads
  WHERE lead_type = 'address'
    AND (data->>'is_current')::boolean IS NOT FALSE
  ORDER BY case_id,
    CASE WHEN status = 'verified' THEN 0 ELSE 1 END,
    confidence_score DESC NULLS LAST,
    last_seen DESC
),

-- Best phone (prioritize mobile, connected, verified)
best_phone AS (
  SELECT DISTINCT ON (case_id)
    case_id,
    data->>'phone_number' as phone_number,
    data->>'phone_type' as phone_type,
    data->>'carrier' as phone_carrier,
    (data->>'is_connected')::boolean as phone_is_connected,
    confidence_score as phone_confidence,
    status as phone_status,
    source as phone_source
  FROM public.debtor_intelligence_leads
  WHERE lead_type = 'phone'
  ORDER BY case_id,
    CASE WHEN status = 'verified' THEN 0 ELSE 1 END,
    CASE WHEN data->>'phone_type' = 'mobile' THEN 0 ELSE 1 END,
    CASE WHEN (data->>'is_connected')::boolean THEN 0 ELSE 1 END,
    confidence_score DESC NULLS LAST,
    last_seen DESC
),

-- Best email
best_email AS (
  SELECT DISTINCT ON (case_id)
    case_id,
    data->>'email_address' as email_address,
    (data->>'is_valid')::boolean as email_is_valid,
    confidence_score as email_confidence,
    status as email_status,
    source as email_source
  FROM public.debtor_intelligence_leads
  WHERE lead_type = 'email'
  ORDER BY case_id,
    CASE WHEN status = 'verified' THEN 0 ELSE 1 END,
    confidence_score DESC NULLS LAST,
    last_seen DESC
),

-- Best bank indicator
best_bank AS (
  SELECT DISTINCT ON (case_id)
    case_id,
    data->>'bank_name' as bank_name,
    data->>'account_type' as bank_account_type,
    data->>'relationship' as bank_relationship,
    data->>'likelihood' as bank_likelihood,
    confidence_score as bank_confidence,
    status as bank_status,
    source as bank_source
  FROM public.debtor_intelligence_leads
  WHERE lead_type IN ('bank', 'banking')
  ORDER BY case_id,
    CASE WHEN status = 'verified' THEN 0 ELSE 1 END,
    confidence_score DESC NULLS LAST,
    last_seen DESC
),

-- Best property
best_property AS (
  SELECT DISTINCT ON (case_id)
    case_id,
    data->>'property_address' as property_address,
    data->>'city' as property_city,
    data->>'state' as property_state,
    data->>'county' as property_county,
    data->>'apn' as property_apn,
    (data->>'estimated_value')::numeric as property_value,
    (data->>'estimated_equity')::numeric as property_equity,
    (data->>'mortgage_balance')::numeric as property_mortgage,
    data->>'ownership_type' as property_ownership_type,
    confidence_score as property_confidence,
    status as property_status,
    source as property_source
  FROM public.debtor_intelligence_leads
  WHERE lead_type = 'property'
  ORDER BY case_id,
    CASE WHEN status = 'verified' THEN 0 ELSE 1 END,
    (data->>'estimated_equity')::numeric DESC NULLS LAST,
    confidence_score DESC NULLS LAST,
    last_seen DESC
),

-- Count verified contact methods for contactability score
contactability AS (
  SELECT 
    case_id,
    SUM(
      CASE 
        WHEN lead_type = 'phone' AND status = 'verified' AND (data->>'is_connected')::boolean AND data->>'phone_type' = 'mobile' THEN 40
        WHEN lead_type = 'phone' AND status = 'verified' AND (data->>'is_connected')::boolean THEN 30
        WHEN lead_type = 'phone' AND (data->>'is_connected')::boolean THEN 20
        WHEN lead_type = 'phone' THEN 5
        WHEN lead_type = 'email' AND status = 'verified' AND (data->>'is_valid')::boolean THEN 30
        WHEN lead_type = 'email' AND (data->>'is_valid')::boolean THEN 20
        WHEN lead_type = 'email' THEN 5
        WHEN lead_type = 'address' AND status = 'verified' AND (data->>'is_current')::boolean THEN 30
        WHEN lead_type = 'address' AND (data->>'is_current')::boolean THEN 20
        WHEN lead_type = 'address' THEN 5
        ELSE 0
      END
    )::integer as contactability_score
  FROM public.debtor_intelligence_leads
  WHERE lead_type IN ('phone', 'email', 'address')
  GROUP BY case_id
)

SELECT 
  c.id as case_id,
  c.case_number,
  c.debtor_name,
  c.debtor_master_id,
  
  -- Employer info
  e.employer_name,
  e.employer_address,
  e.employer_city,
  e.employer_state,
  e.employer_zip,
  e.employer_phone,
  e.job_title,
  e.income,
  e.income_frequency,
  e.employer_confidence,
  e.employer_status,
  e.employer_source,
  
  -- Address info
  a.address_line1,
  a.address_line2,
  a.city,
  a.state,
  a.zip_code,
  a.county,
  a.address_type,
  a.ownership_status,
  a.address_confidence,
  a.address_status,
  a.address_source,
  
  -- Phone info
  p.phone_number,
  p.phone_type,
  p.phone_carrier,
  p.phone_is_connected,
  p.phone_confidence,
  p.phone_status,
  p.phone_source,
  
  -- Email info
  em.email_address,
  em.email_is_valid,
  em.email_confidence,
  em.email_status,
  em.email_source,
  
  -- Bank info
  b.bank_name,
  b.bank_account_type,
  b.bank_relationship,
  b.bank_likelihood,
  b.bank_confidence,
  b.bank_status,
  b.bank_source,
  
  -- Property info
  pr.property_address,
  pr.property_city,
  pr.property_state,
  pr.property_county,
  pr.property_apn,
  pr.property_value,
  pr.property_equity,
  pr.property_mortgage,
  pr.property_ownership_type,
  pr.property_confidence,
  pr.property_status,
  pr.property_source,
  
  -- Contactability
  LEAST(COALESCE(ct.contactability_score, 0), 100) as contactability_score

FROM public.cases c
LEFT JOIN best_employer e ON e.case_id = c.id
LEFT JOIN best_address a ON a.case_id = c.id
LEFT JOIN best_phone p ON p.case_id = c.id
LEFT JOIN best_email em ON em.case_id = c.id
LEFT JOIN best_bank b ON b.case_id = c.id
LEFT JOIN best_property pr ON pr.case_id = c.id
LEFT JOIN contactability ct ON ct.case_id = c.id
WHERE c.status IN ('active', 'pending_review', 'contract_signed', 'acknowledgment_pending', 'awaiting_notarization');

-- 2. Create parameterized function for single case lookup (more efficient)
CREATE OR REPLACE FUNCTION public.get_case_latest_snapshot(p_case_id UUID)
RETURNS TABLE (
  case_id UUID,
  case_number TEXT,
  debtor_name TEXT,
  debtor_master_id UUID,
  employer_name TEXT,
  employer_address TEXT,
  employer_city TEXT,
  employer_state TEXT,
  employer_zip TEXT,
  employer_phone TEXT,
  job_title TEXT,
  income TEXT,
  income_frequency TEXT,
  employer_confidence NUMERIC,
  employer_status TEXT,
  employer_source TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  county TEXT,
  address_type TEXT,
  ownership_status TEXT,
  address_confidence NUMERIC,
  address_status TEXT,
  address_source TEXT,
  phone_number TEXT,
  phone_type TEXT,
  phone_carrier TEXT,
  phone_is_connected BOOLEAN,
  phone_confidence NUMERIC,
  phone_status TEXT,
  phone_source TEXT,
  email_address TEXT,
  email_is_valid BOOLEAN,
  email_confidence NUMERIC,
  email_status TEXT,
  email_source TEXT,
  bank_name TEXT,
  bank_account_type TEXT,
  bank_relationship TEXT,
  bank_likelihood TEXT,
  bank_confidence NUMERIC,
  bank_status TEXT,
  bank_source TEXT,
  property_address TEXT,
  property_city TEXT,
  property_state TEXT,
  property_county TEXT,
  property_apn TEXT,
  property_value NUMERIC,
  property_equity NUMERIC,
  property_mortgage NUMERIC,
  property_ownership_type TEXT,
  property_confidence NUMERIC,
  property_status TEXT,
  property_source TEXT,
  contactability_score INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT * FROM public.debtor_latest_snapshot dls
  WHERE dls.case_id = p_case_id;
END;
$$;

-- Add comment for documentation
COMMENT ON VIEW public.debtor_latest_snapshot IS 'Enforcement-ready view showing best current employer, address, phone, email, bank, and property for each active case';
COMMENT ON FUNCTION public.get_case_latest_snapshot IS 'Efficient single-case lookup for enforcement UI - returns best current info for one case';
