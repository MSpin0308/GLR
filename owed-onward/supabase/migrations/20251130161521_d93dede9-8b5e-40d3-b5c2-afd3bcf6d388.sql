-- Add debtor_county column to cases table for better court/sheriff lookups
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_county text;

-- Add comment explaining the field
COMMENT ON COLUMN public.cases.debtor_county IS 'County where debtor resides, used for court/sheriff lookups';