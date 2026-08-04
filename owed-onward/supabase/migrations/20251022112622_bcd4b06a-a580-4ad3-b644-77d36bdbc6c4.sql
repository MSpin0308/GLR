-- Phase 5: Document Management, Notifications, OTP Verification

-- 1. Extend documents table with e-sign and notary fields
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS requires_signature BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS signature_data JSONB,
ADD COLUMN IF NOT EXISTS signed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS signed_by UUID REFERENCES auth.users,
ADD COLUMN IF NOT EXISTS requires_notary BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS notary_status notary_status DEFAULT 'n/a',
ADD COLUMN IF NOT EXISTS notary_meta JSONB;

-- 2. Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,
  event_type TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  recipient_email TEXT,
  recipient_phone TEXT,
  channel TEXT NOT NULL DEFAULT 'email', -- 'email', 'sms', 'both'
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'sent', 'sent_stub', 'failed'
  sent_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 3. Create OTP verification table
CREATE TABLE IF NOT EXISTS public.otp_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_number TEXT NOT NULL,
  ssn_last4_hash TEXT NOT NULL, -- hashed for comparison
  otp_code TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  verified BOOLEAN DEFAULT FALSE,
  verified_at TIMESTAMP WITH TIME ZONE,
  user_id UUID REFERENCES auth.users,
  attempts INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 4. Extend profiles with notification preferences
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS notify_email BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS notify_sms BOOLEAN DEFAULT FALSE;

-- 5. Create storage bucket for documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  FALSE,
  20971520, -- 20MB
  ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/jpg']
)
ON CONFLICT (id) DO NOTHING;

-- 6. Storage RLS policies for documents bucket
CREATE POLICY "Users can upload documents for cases they access"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'documents' AND
  (
    -- Staff/Admin can upload to any case
    has_role(auth.uid(), 'staff'::app_role) OR
    has_role(auth.uid(), 'admin'::app_role) OR
    -- Creditors can upload to their org's cases
    EXISTS (
      SELECT 1 FROM cases c
      JOIN organization_members om ON om.organization_id = c.organization_id
      WHERE om.user_id = auth.uid()
      AND (storage.foldername(name))[1] = c.id::TEXT
    ) OR
    -- Debtors can upload to their own cases
    EXISTS (
      SELECT 1 FROM cases c
      WHERE c.debtor_id = auth.uid()
      AND (storage.foldername(name))[1] = c.id::TEXT
    )
  )
);

CREATE POLICY "Users can view documents for cases they access"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'documents' AND
  (
    has_role(auth.uid(), 'staff'::app_role) OR
    has_role(auth.uid(), 'admin'::app_role) OR
    EXISTS (
      SELECT 1 FROM cases c
      JOIN organization_members om ON om.organization_id = c.organization_id
      WHERE om.user_id = auth.uid()
      AND (storage.foldername(name))[1] = c.id::TEXT
    ) OR
    EXISTS (
      SELECT 1 FROM cases c
      WHERE c.debtor_id = auth.uid()
      AND (storage.foldername(name))[1] = c.id::TEXT
    )
  )
);

CREATE POLICY "Users can delete documents for cases they manage"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'documents' AND
  (
    has_role(auth.uid(), 'staff'::app_role) OR
    has_role(auth.uid(), 'admin'::app_role)
  )
);

-- 7. RLS for notifications table
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications"
ON public.notifications FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Staff can view all notifications"
ON public.notifications FOR SELECT
USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "System can insert notifications"
ON public.notifications FOR INSERT
WITH CHECK (TRUE); -- Edge functions will use service role

-- 8. RLS for OTP verifications (no direct access, only through functions)
ALTER TABLE public.otp_verifications ENABLE ROW LEVEL SECURITY;

-- No policies - access only through SECURITY DEFINER functions

-- 9. Audit triggers for new tables
CREATE TRIGGER audit_notifications_changes
AFTER INSERT OR UPDATE OR DELETE ON public.notifications
FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_documents_changes
AFTER INSERT OR UPDATE OR DELETE ON public.documents
FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

-- 10. Update trigger for notifications
CREATE TRIGGER update_notifications_updated_at
BEFORE UPDATE ON public.notifications
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 11. Secure function to verify case ownership for OTP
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

-- 12. Function to link verified case to debtor user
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
  AND debtor_id IS NULL; -- Only if not already linked
  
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