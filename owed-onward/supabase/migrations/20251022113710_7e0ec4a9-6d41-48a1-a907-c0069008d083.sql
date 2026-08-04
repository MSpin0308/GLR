-- Add missing audit triggers and fix function search paths

-- Create audit trigger for otp_verifications (only one missing)
CREATE TRIGGER audit_otp_verifications_changes
AFTER INSERT OR UPDATE OR DELETE ON public.otp_verifications
FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

-- Fix search_path for security definer functions to resolve linter warnings
DROP FUNCTION IF EXISTS public.verify_case_for_otp(text, text);
CREATE OR REPLACE FUNCTION public.verify_case_for_otp(
  _case_number TEXT,
  _ssn_last4 TEXT
)
RETURNS TABLE (
  case_id UUID,
  debtor_email TEXT,
  match_found BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id,
    c.debtor_email,
    (c.debtor_ssn_last4 = _ssn_last4) AS match_found
  FROM cases c
  WHERE c.case_number = _case_number
  AND c.debtor_ssn_last4 = _ssn_last4
  AND c.status IN ('active', 'pending_review', 'approved');
END;
$$;

DROP FUNCTION IF EXISTS public.link_case_to_debtor(uuid, uuid);
CREATE OR REPLACE FUNCTION public.link_case_to_debtor(
  _case_id UUID,
  _user_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update case with debtor_id
  UPDATE cases
  SET debtor_id = _user_id
  WHERE id = _case_id
  AND debtor_id IS NULL;
  
  -- Log the linking in audit
  INSERT INTO audit_log (user_id, action, entity_type, entity_id, new_values)
  VALUES (
    _user_id,
    'link_debtor',
    'cases',
    _case_id,
    jsonb_build_object('debtor_id', _user_id, 'linked_at', NOW())
  );
  
  RETURN FOUND;
END;
$$;

-- Add RLS policy for otp_verifications (staff/admin monitoring)
CREATE POLICY "Staff can view OTP verifications"
ON public.otp_verifications FOR SELECT
USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));