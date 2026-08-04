-- Fix the get_masked_ssn function to have proper search_path
CREATE OR REPLACE FUNCTION public.get_masked_ssn(ssn TEXT)
RETURNS TEXT AS $$
BEGIN
  IF ssn IS NULL OR LENGTH(ssn) < 4 THEN
    RETURN NULL;
  END IF;
  RETURN '***-**-' || RIGHT(ssn, 4);
END;
$$ LANGUAGE plpgsql IMMUTABLE SET search_path = public;