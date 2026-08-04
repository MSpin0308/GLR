-- Add client_submitted to the source constraint
ALTER TABLE debtor_intelligence_leads DROP CONSTRAINT IF EXISTS debtor_intelligence_leads_source_check;

ALTER TABLE debtor_intelligence_leads ADD CONSTRAINT debtor_intelligence_leads_source_check 
CHECK (source = ANY (ARRAY[
  'manual_tlo'::text, 
  'manual_accurint'::text, 
  'manual_work_number'::text, 
  'manual_thomas'::text, 
  'osint_bing'::text, 
  'osint_serp'::text, 
  'osint_linkedin'::text, 
  'osint_facebook'::text, 
  'osint_usps'::text, 
  'osint_state_licensing'::text, 
  'osint_business_registry'::text, 
  'ai_photo_analysis'::text, 
  'ai_court_lookup'::text, 
  'ai_sheriff_lookup'::text,
  'client_submitted'::text
]));