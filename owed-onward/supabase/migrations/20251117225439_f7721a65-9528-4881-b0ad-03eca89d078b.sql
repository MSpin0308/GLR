-- Phase 1: Debtor Intelligence System - Database Foundation

-- Debtor profiles (comprehensive worksheet data from clients + staff)
CREATE TABLE public.debtor_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL UNIQUE REFERENCES public.cases(id) ON DELETE CASCADE,
  
  -- Identity & Demographics
  aliases TEXT[],
  approximate_age INTEGER,
  gender TEXT,
  ssn_full_encrypted BYTEA,
  drivers_license_state TEXT CHECK (char_length(drivers_license_state) = 2 OR drivers_license_state IS NULL),
  drivers_license_number_encrypted BYTEA,
  
  -- Living Situation
  owns_home BOOLEAN,
  home_address TEXT,
  home_value_estimate NUMERIC(12,2),
  rents_home BOOLEAN,
  rental_address TEXT,
  rents_apartment BOOLEAN,
  apartment_address TEXT,
  lives_out_of_state BOOLEAN,
  out_of_state_location TEXT,
  
  -- Employment
  is_employed BOOLEAN,
  employer_name TEXT,
  employer_occupation TEXT,
  is_self_employed BOOLEAN,
  self_employed_occupation TEXT,
  doing_business_as TEXT,
  is_unemployed BOOLEAN,
  last_known_employer TEXT,
  is_business_partner BOOLEAN,
  business_partner_description TEXT,
  
  -- Assets
  owns_car BOOLEAN,
  car_year TEXT,
  car_make TEXT,
  car_model TEXT,
  owns_additional_cars BOOLEAN,
  additional_cars_description TEXT,
  owns_boat BOOLEAN,
  boat_description TEXT,
  owns_real_estate BOOLEAN,
  real_estate_description TEXT,
  owns_rental_property BOOLEAN,
  rental_property_description TEXT,
  
  -- Marital & Legal Status
  is_married BOOLEAN,
  spouse_name TEXT,
  is_divorced BOOLEAN,
  divorce_when TEXT,
  divorce_state TEXT CHECK (char_length(divorce_state) = 2 OR divorce_state IS NULL),
  is_incorporated BOOLEAN,
  has_filed_bankruptcy BOOLEAN,
  intends_to_file_bankruptcy BOOLEAN,
  is_fugitive BOOLEAN,
  is_military BOOLEAN,
  has_judgments_against_others BOOLEAN,
  
  -- Prior Enforcement
  prior_garnishments_description TEXT,
  prior_liens_description TEXT,
  has_written_check BOOLEAN,
  
  -- Metadata
  worksheet_filled_by TEXT CHECK (worksheet_filled_by IN ('client', 'staff') OR worksheet_filled_by IS NULL),
  worksheet_filled_at TIMESTAMPTZ,
  last_updated_at TIMESTAMPTZ DEFAULT NOW(),
  additional_notes TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Intelligence leads (OSINT + manual + paid service results)
CREATE TABLE public.debtor_intelligence_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  
  lead_type TEXT NOT NULL CHECK (lead_type IN (
    'employment', 'address', 'asset', 'phone', 'email', 
    'social_profile', 'associate', 'court_info', 'sheriff_info', 'bank'
  )),
  lead_category TEXT,
  
  -- Flexible data storage
  data JSONB NOT NULL,
  
  -- Provenance
  source TEXT NOT NULL CHECK (source IN (
    'manual_tlo', 'manual_accurint', 'manual_work_number', 'manual_thomas',
    'osint_bing', 'osint_serp', 'osint_linkedin', 'osint_facebook', 
    'osint_usps', 'osint_state_licensing', 'osint_business_registry',
    'ai_photo_analysis', 'ai_court_lookup', 'ai_sheriff_lookup'
  )),
  source_url TEXT,
  evidence_file_path TEXT,
  
  confidence_score NUMERIC(3,2) CHECK (confidence_score BETWEEN 0 AND 1),
  
  -- Review workflow
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected', 'conflicted')),
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  
  -- Timestamps
  first_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_debtor_leads_case_id ON public.debtor_intelligence_leads(case_id);
CREATE INDEX idx_debtor_leads_type_status ON public.debtor_intelligence_leads(lead_type, status);
CREATE INDEX idx_debtor_leads_confidence ON public.debtor_intelligence_leads(confidence_score DESC);

-- Research activity log (audit trail + cost tracking with markup)
CREATE TABLE public.debtor_research_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  
  research_type TEXT NOT NULL CHECK (research_type IN (
    'tlo_search', 'accurint_search', 'work_number_verify', 'thomas_search',
    'osint_employment', 'osint_address', 'osint_social', 'ai_photo_analysis',
    'court_sheriff_lookup'
  )),
  
  -- Cost tracking with markup
  cost_dollars NUMERIC(10,2) DEFAULT 0,
  billed_amount NUMERIC(10,2) DEFAULT 0,
  billable_to TEXT CHECK (billable_to IN ('client', 'debtor', 'internal')),
  
  -- What was searched
  search_params JSONB,
  
  -- What was found
  results_summary TEXT,
  leads_generated INTEGER DEFAULT 0,
  
  -- Who did it
  performed_by UUID NOT NULL REFERENCES public.profiles(id),
  performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_research_log_case_id ON public.debtor_research_log(case_id);
CREATE INDEX idx_research_log_type ON public.debtor_research_log(research_type);
CREATE INDEX idx_research_log_performed_at ON public.debtor_research_log(performed_at DESC);

-- Cost catalog (reference table for service pricing with markup)
CREATE TABLE public.skiptracing_cost_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_name TEXT NOT NULL UNIQUE,
  cost_per_use NUMERIC(10,2) NOT NULL,
  default_bill_rate NUMERIC(10,2) NOT NULL,
  billable_default TEXT DEFAULT 'client' CHECK (billable_default IN ('client', 'debtor', 'internal')),
  is_active BOOLEAN DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed initial cost catalog
INSERT INTO public.skiptracing_cost_catalog (service_name, cost_per_use, default_bill_rate, billable_default, notes) VALUES
('OSINT Employment Search', 0.02, 5.00, 'client', 'Free Bing/Serp search + AI analysis'),
('OSINT Address Search', 0.02, 5.00, 'client', 'USPS + public records + AI analysis'),
('OSINT Social Search', 0.02, 5.00, 'client', 'Public social media profile search'),
('OSINT Photo Analysis', 0.05, 10.00, 'client', 'AI vision analysis of uploaded photos'),
('Court/Sheriff Lookup', 0.05, 3.00, 'client', 'On-demand court and sheriff info lookup'),
('Manual TLO Entry', 0.00, 15.00, 'client', 'Staff enters TLO results - charge is for TLO service + labor'),
('Manual Accurint Entry', 0.00, 25.00, 'client', 'Staff enters Accurint results - charge is for service + labor'),
('Manual Work Number Entry', 0.00, 75.00, 'debtor', 'Staff enters Work Number results - recovered from debtor'),
('Manual Thomas Entry', 0.00, 20.00, 'client', 'Staff enters Thomas & Company results - charge is for service + labor');

-- Monitoring schedules (dormant case rechecks)
CREATE TABLE public.debtor_monitoring_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL UNIQUE REFERENCES public.cases(id) ON DELETE CASCADE,
  
  -- Last run timestamps
  last_osint_employment_run TIMESTAMPTZ,
  last_osint_address_run TIMESTAMPTZ,
  last_osint_social_run TIMESTAMPTZ,
  last_paid_service_run TIMESTAMPTZ,
  
  -- Next scheduled runs
  next_employment_check TIMESTAMPTZ,
  next_address_check TIMESTAMPTZ,
  next_full_sweep TIMESTAMPTZ,
  
  -- Monitoring status
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'dormant', 'paused', 'recovered')),
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_monitoring_next_employment ON public.debtor_monitoring_schedules(next_employment_check) WHERE status = 'active';
CREATE INDEX idx_monitoring_next_address ON public.debtor_monitoring_schedules(next_address_check) WHERE status = 'active';

-- Debtor alerts (notifications for new findings)
CREATE TABLE public.debtor_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  
  alert_type TEXT NOT NULL CHECK (alert_type IN (
    'new_employer_found', 'new_address_found', 'confidence_boost', 
    'social_activity_detected', 'paid_service_recommended'
  )),
  alert_message TEXT NOT NULL,
  
  -- Link to the lead that triggered it
  lead_id UUID REFERENCES public.debtor_intelligence_leads(id),
  
  status TEXT DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'acted')),
  read_by UUID REFERENCES public.profiles(id),
  read_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_debtor_alerts_case_status ON public.debtor_alerts(case_id, status);
CREATE INDEX idx_debtor_alerts_created ON public.debtor_alerts(created_at DESC);

-- RLS Policies

-- Debtor profiles: Admin/staff can manage, creditors can view their own
ALTER TABLE public.debtor_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and staff can manage all debtor profiles"
  ON public.debtor_profiles
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'staff')
    )
  );

CREATE POLICY "Creditors can view their own case debtor profiles"
  ON public.debtor_profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.cases
      JOIN public.organization_members om ON om.organization_id = cases.organization_id
      WHERE cases.id = debtor_profiles.case_id
      AND om.user_id = auth.uid()
    )
  );

-- Intelligence leads: Similar access pattern
ALTER TABLE public.debtor_intelligence_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and staff can manage all intelligence leads"
  ON public.debtor_intelligence_leads
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'staff')
    )
  );

CREATE POLICY "Creditors can view their own case intelligence leads"
  ON public.debtor_intelligence_leads
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.cases
      JOIN public.organization_members om ON om.organization_id = cases.organization_id
      WHERE cases.id = debtor_intelligence_leads.case_id
      AND om.user_id = auth.uid()
    )
  );

-- Research log: Admin/staff only (sensitive cost info)
ALTER TABLE public.debtor_research_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and staff can manage research logs"
  ON public.debtor_research_log
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'staff')
    )
  );

-- Cost catalog: Admin/staff only
ALTER TABLE public.skiptracing_cost_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and staff can manage cost catalog"
  ON public.skiptracing_cost_catalog
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'staff')
    )
  );

-- Monitoring schedules: Admin/staff only
ALTER TABLE public.debtor_monitoring_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and staff can manage monitoring schedules"
  ON public.debtor_monitoring_schedules
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'staff')
    )
  );

-- Debtor alerts: Admin/staff can manage, creditors can view their own
ALTER TABLE public.debtor_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and staff can manage all alerts"
  ON public.debtor_alerts
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'staff')
    )
  );

CREATE POLICY "Creditors can view their own case alerts"
  ON public.debtor_alerts
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.cases
      JOIN public.organization_members om ON om.organization_id = cases.organization_id
      WHERE cases.id = debtor_alerts.case_id
      AND om.user_id = auth.uid()
    )
  );

-- Update triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_debtor_profiles_updated_at
  BEFORE UPDATE ON public.debtor_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_skiptracing_cost_catalog_updated_at
  BEFORE UPDATE ON public.skiptracing_cost_catalog
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_debtor_monitoring_schedules_updated_at
  BEFORE UPDATE ON public.debtor_monitoring_schedules
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();