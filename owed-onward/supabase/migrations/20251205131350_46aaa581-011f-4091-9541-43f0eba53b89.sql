-- Add missing employer_name column to cases table
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS employer_name TEXT;

-- Add additional vehicle detail columns for proper mapping
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS vehicle_year TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS vehicle_make TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS vehicle_model TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS vehicle_vin TEXT;

-- Add debtor gender column
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_gender TEXT;

-- Add past employers as JSONB for flexible storage
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS past_employers JSONB DEFAULT '[]'::jsonb;

-- Add legal history fields
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS known_divorces TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS known_court_cases TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS prior_garnishments TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS prior_levies TEXT;