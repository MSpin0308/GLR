-- Drop the existing check constraint and recreate with all existing types plus clerk_info
ALTER TABLE public.debtor_intelligence_leads 
DROP CONSTRAINT IF EXISTS debtor_intelligence_leads_lead_type_check;

ALTER TABLE public.debtor_intelligence_leads 
ADD CONSTRAINT debtor_intelligence_leads_lead_type_check 
CHECK (lead_type IN ('address', 'phone', 'email', 'employment', 'bank_account', 'bank', 'real_property', 'vehicle', 'social_media', 'social_profile', 'associate', 'business', 'asset', 'court_info', 'sheriff_info', 'clerk_info', 'other'));