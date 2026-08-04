-- Add judgment_county column to cases table (separate from debtor_county which is debtor's address county)
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS judgment_county text;

-- Add comment explaining the difference
COMMENT ON COLUMN public.cases.judgment_county IS 'County where the judgment was entered (court jurisdiction)';
COMMENT ON COLUMN public.cases.debtor_county IS 'County where the debtor resides (part of debtor address)';