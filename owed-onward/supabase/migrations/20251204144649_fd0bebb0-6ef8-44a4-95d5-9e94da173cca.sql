-- Add verification_method and rejection_reason columns to debtor_intelligence_leads
ALTER TABLE public.debtor_intelligence_leads 
ADD COLUMN IF NOT EXISTS verification_method text,
ADD COLUMN IF NOT EXISTS rejection_reason text;

-- Add comment for verification_method
COMMENT ON COLUMN public.debtor_intelligence_leads.verification_method IS 'Method used to verify lead: phone_call, document, skip_trace, cross_reference, site_visit, other';

-- Add comment for rejection_reason  
COMMENT ON COLUMN public.debtor_intelligence_leads.rejection_reason IS 'Reason for rejecting lead: wrong_person, outdated, duplicate, insufficient_evidence, other';