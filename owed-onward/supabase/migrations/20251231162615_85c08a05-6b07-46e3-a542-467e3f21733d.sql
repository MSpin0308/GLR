-- Add final rejection fields to cases table
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS is_final_rejection boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS final_rejection_reason text,
ADD COLUMN IF NOT EXISTS final_rejection_date timestamptz,
ADD COLUMN IF NOT EXISTS final_rejection_by uuid REFERENCES public.profiles(id);

-- Add index for final rejections
CREATE INDEX IF NOT EXISTS idx_cases_final_rejection ON public.cases(is_final_rejection) WHERE is_final_rejection = true;

-- Create function to check debtor rejection history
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
BEGIN
  RETURN QUERY
  SELECT 
    c.id as case_id,
    c.case_number,
    o.name as organization_name,
    c.rejection_category,
    c.rejection_notes,
    c.rejection_date,
    c.is_final_rejection,
    c.final_rejection_reason
  FROM public.cases c
  LEFT JOIN public.organizations o ON c.organization_id = o.id
  WHERE 
    c.status IN ('rejected', 'archived')
    AND (
      -- Match by normalized name (case-insensitive, trimmed)
      LOWER(TRIM(c.debtor_name)) = LOWER(TRIM(p_debtor_name))
      -- Or match by SSN last 4 if provided
      OR (p_ssn_last4 IS NOT NULL AND c.debtor_ssn_last4 = p_ssn_last4)
    )
  ORDER BY c.rejection_date DESC NULLS LAST;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;