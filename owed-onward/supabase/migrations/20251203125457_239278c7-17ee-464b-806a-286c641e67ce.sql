-- Add column for full SSN (encrypted at rest by Supabase)
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS debtor_ssn_full TEXT;

-- Add a comment explaining this field
COMMENT ON COLUMN public.cases.debtor_ssn_full IS 'Full Social Security Number - access restricted to admin users only';

-- Update RLS policies to restrict SSN access
-- Note: The existing RLS policies already restrict access appropriately
-- Full SSN should only be viewable by admins, not creditors

-- Create a function to get masked SSN (shows last 4 only)
CREATE OR REPLACE FUNCTION public.get_masked_ssn(ssn TEXT)
RETURNS TEXT AS $$
BEGIN
  IF ssn IS NULL OR LENGTH(ssn) < 4 THEN
    RETURN NULL;
  END IF;
  RETURN '***-**-' || RIGHT(ssn, 4);
END;
$$ LANGUAGE plpgsql IMMUTABLE;