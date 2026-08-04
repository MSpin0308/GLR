-- Add enhanced intake fields to cases table for AI PI optimization

-- Information recency fields
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS address_last_verified_date date;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS employment_last_verified_date date;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS info_source text;

-- Social media and contact intelligence
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_facebook_url text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_linkedin_url text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_instagram_handle text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_other_social text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS known_bank_name text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS vehicle_license_plate text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS vehicle_description text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS employer_address text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS employer_phone text;

-- Previous addresses and known associates (JSONB for flexibility)
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS previous_addresses jsonb DEFAULT '[]'::jsonb;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS known_associates jsonb DEFAULT '{}'::jsonb;

-- Business debtor fields (for when debtor IS a business or OWNS a business)
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_business_name text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_business_type text; -- LLC, Corp, Sole Prop, Partnership, etc.
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_business_ein text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_business_address text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_business_city text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_business_state text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_business_zip text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_business_phone text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_business_website text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_registered_agent_name text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_registered_agent_address text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_business_officers jsonb DEFAULT '[]'::jsonb; -- Array of {name, title}
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_owns_business boolean DEFAULT false;

-- Add comments for documentation
COMMENT ON COLUMN public.cases.address_last_verified_date IS 'When client last verified the debtor address (for recency weighting)';
COMMENT ON COLUMN public.cases.employment_last_verified_date IS 'When client last verified debtor employment';
COMMENT ON COLUMN public.cases.info_source IS 'How client knows debtor info: personal_knowledge, court_records, skip_trace, social_media, other';
COMMENT ON COLUMN public.cases.previous_addresses IS 'JSON array of previous known addresses with dates';
COMMENT ON COLUMN public.cases.known_associates IS 'JSON object with relatives, roommates, coworkers, business_associates arrays';
COMMENT ON COLUMN public.cases.debtor_business_officers IS 'JSON array of business officers/owners {name, title}';