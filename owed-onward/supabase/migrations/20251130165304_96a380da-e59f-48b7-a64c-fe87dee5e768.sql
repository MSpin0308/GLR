-- Add debtor identity fields to cases table
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS debtor_aliases text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS debtor_dob date,
ADD COLUMN IF NOT EXISTS debtor_dl_number text,
ADD COLUMN IF NOT EXISTS debtor_dl_state text,
ADD COLUMN IF NOT EXISTS debtor_marital_status text,
ADD COLUMN IF NOT EXISTS debtor_spouse_name text,
ADD COLUMN IF NOT EXISTS debtor_known_associates text;

-- Add comment for documentation
COMMENT ON COLUMN public.cases.debtor_aliases IS 'Known aliases/AKAs for the debtor';
COMMENT ON COLUMN public.cases.debtor_dob IS 'Debtor date of birth';
COMMENT ON COLUMN public.cases.debtor_dl_number IS 'Debtor driver license number';
COMMENT ON COLUMN public.cases.debtor_dl_state IS 'State that issued debtor driver license';
COMMENT ON COLUMN public.cases.debtor_marital_status IS 'Debtor marital status (single, married, divorced, widowed)';
COMMENT ON COLUMN public.cases.debtor_spouse_name IS 'Name of debtor spouse if married';
COMMENT ON COLUMN public.cases.debtor_known_associates IS 'Known associates or co-residents';