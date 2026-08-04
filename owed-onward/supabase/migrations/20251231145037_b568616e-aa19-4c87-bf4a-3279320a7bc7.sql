-- Add dedicated rejection fields to cases table
ALTER TABLE public.cases
ADD COLUMN IF NOT EXISTS rejection_category text,
ADD COLUMN IF NOT EXISTS rejection_notes text,
ADD COLUMN IF NOT EXISTS rejection_date timestamptz,
ADD COLUMN IF NOT EXISTS rejected_by uuid REFERENCES public.profiles(id);

-- Add index for efficient rejection queries
CREATE INDEX IF NOT EXISTS idx_cases_rejection_category ON public.cases(rejection_category) WHERE status = 'rejected';
CREATE INDEX IF NOT EXISTS idx_cases_rejected_date ON public.cases(rejection_date) WHERE status = 'rejected';

-- Add resubmission tracking fields
ALTER TABLE public.cases
ADD COLUMN IF NOT EXISTS resubmission_count integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_resubmitted_at timestamptz,
ADD COLUMN IF NOT EXISTS resubmission_notes text;

-- Create a case_resubmissions table to track re-review requests
CREATE TABLE IF NOT EXISTS public.case_resubmissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  submitted_by uuid REFERENCES public.profiles(id),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  notes text,
  new_info_summary text,
  document_ids uuid[] DEFAULT '{}',
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES public.profiles(id),
  review_outcome text, -- 'approved', 'rejected_again'
  review_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on case_resubmissions
ALTER TABLE public.case_resubmissions ENABLE ROW LEVEL SECURITY;

-- RLS policies for case_resubmissions
CREATE POLICY "Creditors can view their case resubmissions"
ON public.case_resubmissions
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM cases c
  WHERE c.id = case_resubmissions.case_id
  AND c.creditor_id = auth.uid()
));

CREATE POLICY "Creditors can create resubmissions for their rejected cases"
ON public.case_resubmissions
FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM cases c
  WHERE c.id = case_resubmissions.case_id
  AND c.creditor_id = auth.uid()
  AND c.status = 'rejected'
));

CREATE POLICY "Staff can manage all resubmissions"
ON public.case_resubmissions
FOR ALL
USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

-- Add comment for documentation
COMMENT ON TABLE public.case_resubmissions IS 'Tracks client requests to re-review rejected cases with new information';