-- Add workflow tracking fields to enforcement_procedures
ALTER TABLE public.enforcement_procedures
ADD COLUMN IF NOT EXISTS performed_by text,
ADD COLUMN IF NOT EXISTS step_type text,
ADD COLUMN IF NOT EXISTS requires_court_filing boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS filing_method text,
ADD COLUMN IF NOT EXISTS documents_submitted text[],
ADD COLUMN IF NOT EXISTS court_processing_time text,
ADD COLUMN IF NOT EXISTS court_returns text,
ADD COLUMN IF NOT EXISTS court_return_method text,
ADD COLUMN IF NOT EXISTS blocked_until text,
ADD COLUMN IF NOT EXISTS blocking_event_type text,
ADD COLUMN IF NOT EXISTS blocking_days integer,
ADD COLUMN IF NOT EXISTS requires_debtor_notice boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS notice_type text,
ADD COLUMN IF NOT EXISTS notice_timing text,
ADD COLUMN IF NOT EXISTS notice_wait_days integer,
ADD COLUMN IF NOT EXISTS debtor_can_respond text,
ADD COLUMN IF NOT EXISTS if_debtor_responds text,
ADD COLUMN IF NOT EXISTS if_debtor_silent text,
ADD COLUMN IF NOT EXISTS court_fee_amount numeric(10,2),
ADD COLUMN IF NOT EXISTS court_fee_description text,
ADD COLUMN IF NOT EXISTS sheriff_fee_amount numeric(10,2),
ADD COLUMN IF NOT EXISTS sheriff_fee_description text,
ADD COLUMN IF NOT EXISTS other_fees jsonb,
ADD COLUMN IF NOT EXISTS requires_generated_document boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS generated_document_types text[],
ADD COLUMN IF NOT EXISTS common_mistakes text,
ADD COLUMN IF NOT EXISTS tips text,
ADD COLUMN IF NOT EXISTS county_variations text;

-- Create enforcement step dependencies table
CREATE TABLE IF NOT EXISTS public.enforcement_step_dependencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  procedure_step_id uuid REFERENCES public.enforcement_procedures(id) ON DELETE CASCADE,
  depends_on_step_id uuid REFERENCES public.enforcement_procedures(id) ON DELETE CASCADE,
  dependency_type text NOT NULL DEFAULT 'must_complete',
  condition text,
  created_at timestamp with time zone DEFAULT now()
);

-- Create case docketing records table
CREATE TABLE IF NOT EXISTS public.case_docketing_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES public.cases(id) ON DELETE CASCADE,
  county_name text NOT NULL,
  state_code text NOT NULL DEFAULT 'MN',
  docketed_date date,
  docket_number text,
  expires_date date,
  status text DEFAULT 'pending',
  filing_fee numeric(10,2),
  filing_receipt_url text,
  notes text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on new tables
ALTER TABLE public.enforcement_step_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_docketing_records ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for enforcement_step_dependencies (admin only)
CREATE POLICY "Admins can view step dependencies"
ON public.enforcement_step_dependencies
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('admin', 'staff')
  )
);

CREATE POLICY "Admins can manage step dependencies"
ON public.enforcement_step_dependencies
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role = 'admin'
  )
);

-- Create RLS policies for case_docketing_records
CREATE POLICY "Staff can view docketing records"
ON public.case_docketing_records
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('admin', 'staff')
  )
);

CREATE POLICY "Staff can manage docketing records"
ON public.case_docketing_records
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('admin', 'staff')
  )
);

-- Add indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_case_docketing_case_id ON public.case_docketing_records(case_id);
CREATE INDEX IF NOT EXISTS idx_case_docketing_status ON public.case_docketing_records(status);
CREATE INDEX IF NOT EXISTS idx_step_dependencies_procedure ON public.enforcement_step_dependencies(procedure_step_id);