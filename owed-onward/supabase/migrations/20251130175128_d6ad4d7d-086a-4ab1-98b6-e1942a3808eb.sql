-- Add separated name fields to cases table
ALTER TABLE public.cases
ADD COLUMN IF NOT EXISTS debtor_first_name text,
ADD COLUMN IF NOT EXISTS debtor_middle_name text,
ADD COLUMN IF NOT EXISTS debtor_last_name text;

-- Create index for name searches
CREATE INDEX IF NOT EXISTS idx_cases_debtor_names ON public.cases(debtor_first_name, debtor_last_name);