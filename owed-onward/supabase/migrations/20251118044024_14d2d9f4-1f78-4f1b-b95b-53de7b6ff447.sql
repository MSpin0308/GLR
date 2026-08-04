-- Add application_source column to track where partner applications originate
-- This helps distinguish between applications from the dashboard vs public website

ALTER TABLE public.bulk_case_submissions 
ADD COLUMN IF NOT EXISTS application_source TEXT 
CHECK (application_source IN ('website', 'dashboard'));

-- Create index for analytics queries
CREATE INDEX IF NOT EXISTS idx_bulk_submissions_source 
ON public.bulk_case_submissions(application_source) 
WHERE application_source IS NOT NULL;

COMMENT ON COLUMN public.bulk_case_submissions.application_source IS 'Source of partner application: website or dashboard';