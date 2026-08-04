-- Add has_own_judgments and additional_details columns to bulk_case_submissions
ALTER TABLE public.bulk_case_submissions 
ADD COLUMN IF NOT EXISTS has_own_judgments text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS additional_details text DEFAULT NULL;

-- Add comment for clarity
COMMENT ON COLUMN public.bulk_case_submissions.has_own_judgments IS 'yes = has own judgments, no = refers others only, both = has judgments and refers';
COMMENT ON COLUMN public.bulk_case_submissions.additional_details IS 'Applicant-provided additional details, separate from admin notes';