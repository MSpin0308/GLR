-- Add contact tracking and rejection columns to leads table
ALTER TABLE public.leads
ADD COLUMN IF NOT EXISTS contact_attempts integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_contact_attempt timestamp with time zone,
ADD COLUMN IF NOT EXISTS contact_outcome text,
ADD COLUMN IF NOT EXISTS rejection_reason text,
ADD COLUMN IF NOT EXISTS rejection_notes text,
ADD COLUMN IF NOT EXISTS auto_archive_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS document_url text,
ADD COLUMN IF NOT EXISTS preferred_contact_method text,
ADD COLUMN IF NOT EXISTS industry_specific_answers jsonb DEFAULT '{}'::jsonb;

-- Add same columns to bulk_case_submissions table
ALTER TABLE public.bulk_case_submissions
ADD COLUMN IF NOT EXISTS contact_attempts integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_contact_attempt timestamp with time zone,
ADD COLUMN IF NOT EXISTS contact_outcome text,
ADD COLUMN IF NOT EXISTS rejection_reason text,
ADD COLUMN IF NOT EXISTS rejection_notes text,
ADD COLUMN IF NOT EXISTS auto_archive_at timestamp with time zone;

-- Create index on auto_archive_at for efficient archiving queries
CREATE INDEX IF NOT EXISTS idx_leads_auto_archive ON public.leads(auto_archive_at) WHERE auto_archive_at IS NOT NULL AND status = 'rejected';
CREATE INDEX IF NOT EXISTS idx_bulk_auto_archive ON public.bulk_case_submissions(auto_archive_at) WHERE auto_archive_at IS NOT NULL AND status = 'rejected';