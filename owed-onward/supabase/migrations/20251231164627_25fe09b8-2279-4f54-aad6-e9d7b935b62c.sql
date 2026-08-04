
-- Drop and recreate the function with enhanced fuzzy matching
DROP FUNCTION IF EXISTS check_debtor_rejection_history(text, text);

CREATE OR REPLACE FUNCTION public.check_debtor_rejection_history(
  p_debtor_name text,
  p_ssn_last4 text DEFAULT NULL
)
RETURNS TABLE(
  case_id uuid,
  case_number text,
  organization_name text,
  rejection_category text,
  rejection_notes text,
  rejection_date timestamptz,
  is_final_rejection boolean,
  final_rejection_reason text
) AS $$
DECLARE
  v_name_normalized text;
  v_first_name text;
  v_last_name text;
  v_name_parts text[];
BEGIN
  -- Normalize the input name: lowercase, trim, remove extra spaces
  v_name_normalized := lower(trim(regexp_replace(p_debtor_name, '\s+', ' ', 'g')));
  
  -- Split name into parts for partial matching
  v_name_parts := string_to_array(v_name_normalized, ' ');
  
  -- Extract first and last name (handle various formats)
  IF array_length(v_name_parts, 1) >= 2 THEN
    v_first_name := v_name_parts[1];
    v_last_name := v_name_parts[array_length(v_name_parts, 1)];
  ELSE
    v_first_name := v_name_normalized;
    v_last_name := v_name_normalized;
  END IF;
  
  RETURN QUERY
  SELECT DISTINCT
    c.id as case_id,
    c.case_number,
    o.name as organization_name,
    c.rejection_category,
    c.rejection_notes,
    c.rejection_date,
    COALESCE(c.is_final_rejection, false) as is_final_rejection,
    c.final_rejection_reason
  FROM cases c
  LEFT JOIN organizations o ON c.organization_id = o.id
  WHERE 
    c.status IN ('rejected', 'archived')
    AND c.rejection_category IS NOT NULL
    AND (
      -- Exact name match (case insensitive)
      lower(trim(c.debtor_name)) = v_name_normalized
      -- OR SSN last 4 match (strong identifier)
      OR (p_ssn_last4 IS NOT NULL AND c.debtor_ssn_last4 = p_ssn_last4)
      -- OR First AND Last name both appear in the debtor name
      OR (
        lower(c.debtor_name) LIKE '%' || v_first_name || '%'
        AND lower(c.debtor_name) LIKE '%' || v_last_name || '%'
      )
      -- OR Input name appears as substring of stored name (handles nicknames)
      OR lower(c.debtor_name) LIKE '%' || v_name_normalized || '%'
      -- OR Stored name appears as substring of input (handles full name vs partial)
      OR v_name_normalized LIKE '%' || lower(trim(c.debtor_name)) || '%'
    )
  ORDER BY c.rejection_date DESC NULLS LAST;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.check_debtor_rejection_history(text, text) TO authenticated;
