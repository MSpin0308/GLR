-- Drop the existing source check constraint and recreate with ai_clerk_lookup included
ALTER TABLE public.debtor_intelligence_leads 
DROP CONSTRAINT IF EXISTS debtor_intelligence_leads_source_check;

ALTER TABLE public.debtor_intelligence_leads 
ADD CONSTRAINT debtor_intelligence_leads_source_check 
CHECK (source IN ('client_submitted', 'manual_tlo', 'manual_accurint', 'manual_worknumber', 'osint_serp', 'osint_linkedin', 'osint_facebook', 'osint_bing', 'osint_google', 'osint_state_licensing', 'osint_property_records', 'ai_court_lookup', 'ai_sheriff_lookup', 'ai_clerk_lookup', 'paid_tlo', 'paid_accurint', 'paid_worknumber', 'other'));