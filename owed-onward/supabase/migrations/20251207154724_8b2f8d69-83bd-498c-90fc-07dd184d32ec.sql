-- Create dedicated partner_applications table
CREATE TABLE public.partner_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Basic contact info
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  state TEXT,
  
  -- Business info
  client_type TEXT,
  years_in_business TEXT,
  business_ein TEXT,
  business_website TEXT,
  professional_license_number TEXT,
  professional_license_state TEXT,
  
  -- Volume info
  estimated_annual_volume TEXT,
  estimated_case_count INTEGER NOT NULL DEFAULT 0,
  total_judgment_value TEXT,
  
  -- Partner type selection (CRITICAL: client, referral, or both)
  partner_type_interest TEXT NOT NULL DEFAULT 'client',
  
  -- Trust scoring
  trust_score INTEGER,
  verification_results JSONB DEFAULT '{}'::jsonb,
  business_references JSONB DEFAULT '[]'::jsonb,
  
  -- Consent
  consent_given BOOLEAN DEFAULT false,
  
  -- Workflow status
  status TEXT NOT NULL DEFAULT 'pending',
  notes TEXT,
  assigned_to UUID REFERENCES auth.users(id),
  
  -- Rejection tracking
  rejection_reason_category TEXT,
  rejection_reason_details TEXT,
  improvement_suggestions TEXT,
  rejection_count INTEGER DEFAULT 0,
  can_reapply BOOLEAN DEFAULT true,
  withdrawn_at TIMESTAMPTZ,
  withdrawn_reason TEXT,
  
  -- Approval tracking
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES auth.users(id),
  organization_id UUID REFERENCES public.organizations(id),
  
  -- Attribution
  session_id TEXT,
  page_path TEXT,
  ft_source TEXT,
  ft_medium TEXT,
  ft_campaign TEXT,
  lt_source TEXT,
  lt_medium TEXT,
  lt_campaign TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.partner_applications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admin and staff can view all partner applications"
  ON public.partner_applications FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));

CREATE POLICY "Admin and staff can manage partner applications"
  ON public.partner_applications FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));

CREATE POLICY "Anyone can submit partner applications"
  ON public.partner_applications FOR INSERT
  WITH CHECK (true);

-- Index for common queries
CREATE INDEX idx_partner_applications_status ON public.partner_applications(status);
CREATE INDEX idx_partner_applications_partner_type ON public.partner_applications(partner_type_interest);
CREATE INDEX idx_partner_applications_trust_score ON public.partner_applications(trust_score);

-- Trigger for updated_at
CREATE TRIGGER update_partner_applications_updated_at
  BEFORE UPDATE ON public.partner_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();