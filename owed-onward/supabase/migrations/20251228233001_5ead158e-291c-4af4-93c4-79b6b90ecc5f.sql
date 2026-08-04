-- Add industry_specific_answers JSONB column to leads table
ALTER TABLE public.leads 
ADD COLUMN IF NOT EXISTS industry_specific_answers jsonb DEFAULT '{}'::jsonb;

-- Add comment for documentation
COMMENT ON COLUMN public.leads.industry_specific_answers IS 'Industry-specific form responses based on client type captured from single case submissions';