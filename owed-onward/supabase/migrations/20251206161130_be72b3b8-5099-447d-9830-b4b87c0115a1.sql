
-- =====================================================
-- PHASE 1A: CREATE TRACE_RUNS TABLE
-- =====================================================

-- 1. Create trace_runs table to track each skip-trace search
CREATE TABLE IF NOT EXISTS public.trace_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  debtor_master_id UUID REFERENCES public.debtors(id),
  candidate_id UUID REFERENCES public.debtor_candidates(id),
  
  -- Provider & search info
  provider TEXT NOT NULL CHECK (provider IN ('TRACERS', 'TLO', 'ACCURINT', 'WORKNUMBER', 'OTHER')),
  search_type TEXT NOT NULL DEFAULT 'FULL_PROFILE' CHECK (search_type IN (
    'FULL_PROFILE', 'EMPLOYMENT_ONLY', 'ADDRESS_ONLY', 'PHONE_ONLY', 
    'ASSET_SEARCH', 'CRIMINAL_CHECK', 'CUSTOM'
  )),
  
  -- Timing & status
  requested_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'SUCCESS', 'PARTIAL', 'FAILED', 'CANCELLED')),
  
  -- Cost tracking
  cost_cents INTEGER DEFAULT 0,
  
  -- Search parameters used
  search_params JSONB DEFAULT '{}',
  
  -- Raw response storage (for audit/comparison)
  raw_payload JSONB,
  leads_created_count INTEGER DEFAULT 0,
  
  -- Error handling
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  
  -- Audit
  requested_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 2. Create enforcement-focused indexes on debtor_intelligence_leads
-- Index for current employment lookups (wage garnishment)
CREATE INDEX IF NOT EXISTS idx_leads_current_employment 
ON public.debtor_intelligence_leads(case_id, (data->>'is_current'))
WHERE lead_type = 'employment' AND status = 'verified';

-- Index for employer name + state (batch garnishment targeting)
CREATE INDEX IF NOT EXISTS idx_leads_employer_state 
ON public.debtor_intelligence_leads(
  (data->>'employer_name'),
  (data->>'employer_state')
)
WHERE lead_type = 'employment';

-- Index for banking leads (bank levy targeting)
CREATE INDEX IF NOT EXISTS idx_leads_banking 
ON public.debtor_intelligence_leads(
  (data->>'bank_name'),
  (data->>'relationship')
)
WHERE lead_type IN ('bank', 'banking');

-- Index for property leads by state/county (property lien filing)
CREATE INDEX IF NOT EXISTS idx_leads_property_jurisdiction 
ON public.debtor_intelligence_leads(
  (data->>'state'),
  (data->>'county'),
  (data->>'apn')
)
WHERE lead_type = 'property';

-- Index for current phone/email (contactability)
CREATE INDEX IF NOT EXISTS idx_leads_contact_current 
ON public.debtor_intelligence_leads(case_id, lead_type, (data->>'is_connected'))
WHERE lead_type IN ('phone', 'email') AND status IN ('verified', 'pending');

-- 3. Create indexes on trace_runs table
CREATE INDEX IF NOT EXISTS idx_trace_runs_case_id ON public.trace_runs(case_id);
CREATE INDEX IF NOT EXISTS idx_trace_runs_provider_status ON public.trace_runs(provider, status);
CREATE INDEX IF NOT EXISTS idx_trace_runs_requested_at ON public.trace_runs(requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_trace_runs_candidate ON public.trace_runs(candidate_id) WHERE candidate_id IS NOT NULL;

-- 4. Add trace_run_id to debtor_intelligence_leads for linking
ALTER TABLE public.debtor_intelligence_leads
ADD COLUMN IF NOT EXISTS trace_run_id UUID REFERENCES public.trace_runs(id);

-- Index for trace run lookups
CREATE INDEX IF NOT EXISTS idx_leads_trace_run ON public.debtor_intelligence_leads(trace_run_id) 
WHERE trace_run_id IS NOT NULL;

-- 5. Enable RLS on trace_runs
ALTER TABLE public.trace_runs ENABLE ROW LEVEL SECURITY;

-- RLS policies for trace_runs
CREATE POLICY "Staff can manage trace runs"
ON public.trace_runs FOR ALL
USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Creditors can view trace runs for their cases"
ON public.trace_runs FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.cases c
  WHERE c.id = trace_runs.case_id
  AND c.creditor_id = auth.uid()
));

-- 6. Create updated_at trigger for trace_runs
CREATE TRIGGER update_trace_runs_updated_at
BEFORE UPDATE ON public.trace_runs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- 7. Add comment for documentation
COMMENT ON TABLE public.trace_runs IS 'Tracks each Tracers/TLO/Accurint/WorkNumber skip-trace search for audit, cost tracking, and comparison';
