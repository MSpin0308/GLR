-- Add industry_specific_answers JSONB column to both tables
ALTER TABLE public.partner_applications 
ADD COLUMN IF NOT EXISTS industry_specific_answers jsonb DEFAULT '{}'::jsonb;

ALTER TABLE public.bulk_case_submissions 
ADD COLUMN IF NOT EXISTS industry_specific_answers jsonb DEFAULT '{}'::jsonb;

-- Add comments for documentation
COMMENT ON COLUMN public.partner_applications.industry_specific_answers IS 'Industry-specific form responses based on business type (e.g., portfolio size for investors, units managed for landlords)';
COMMENT ON COLUMN public.bulk_case_submissions.industry_specific_answers IS 'Industry-specific form responses based on business type (e.g., portfolio size for investors, units managed for landlords)';