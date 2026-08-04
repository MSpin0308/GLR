-- State Enforcement Rules - stores statutes and legal requirements
CREATE TABLE public.state_enforcement_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_code TEXT NOT NULL,
  rule_category TEXT NOT NULL,
  statute_reference TEXT,
  rule_name TEXT NOT NULL,
  rule_content TEXT NOT NULL,
  rule_summary TEXT,
  source_url TEXT,
  effective_date DATE,
  is_current BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enforcement Forms - catalog of all official and AI-generatable forms
CREATE TABLE public.enforcement_forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_code TEXT NOT NULL,
  county TEXT,
  form_category TEXT NOT NULL,
  form_number TEXT,
  form_name TEXT NOT NULL,
  form_purpose TEXT,
  official_form_url TEXT,
  storage_path TEXT,
  is_official_required BOOLEAN DEFAULT false,
  is_fillable_pdf BOOLEAN DEFAULT false,
  can_ai_generate BOOLEAN DEFAULT false,
  fillable_fields JSONB DEFAULT '[]'::jsonb,
  merge_fields JSONB DEFAULT '[]'::jsonb,
  related_statute TEXT,
  document_template_id UUID REFERENCES document_templates(id),
  enforcement_types TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enforcement Procedures - step-by-step workflows
CREATE TABLE public.enforcement_procedures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_code TEXT NOT NULL,
  enforcement_type TEXT NOT NULL,
  step_number INT NOT NULL,
  step_name TEXT NOT NULL,
  step_description TEXT,
  required_form_ids UUID[] DEFAULT '{}',
  timing_requirements TEXT,
  statutory_basis TEXT,
  is_mandatory BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- County Sheriff Info - county-specific requirements
CREATE TABLE public.county_sheriff_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_code TEXT NOT NULL,
  county_name TEXT NOT NULL,
  sheriff_office_name TEXT,
  address TEXT,
  phone TEXT,
  website_url TEXT,
  civil_division_url TEXT,
  levy_packet_url TEXT,
  fee_schedule_url TEXT,
  accepts_efiling BOOLEAN DEFAULT false,
  special_requirements JSONB DEFAULT '{}'::jsonb,
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- AI Document Prompts - base prompts for AI document generation
CREATE TABLE public.ai_document_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_code TEXT NOT NULL,
  document_type TEXT NOT NULL,
  base_prompt TEXT NOT NULL,
  required_merge_fields JSONB DEFAULT '[]'::jsonb,
  output_format TEXT DEFAULT 'docx',
  validation_rules JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.state_enforcement_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enforcement_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enforcement_procedures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.county_sheriff_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_document_prompts ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Allow authenticated users to read all
CREATE POLICY "Allow authenticated read state_enforcement_rules"
ON public.state_enforcement_rules FOR SELECT
TO authenticated USING (true);

CREATE POLICY "Allow authenticated read enforcement_forms"
ON public.enforcement_forms FOR SELECT
TO authenticated USING (true);

CREATE POLICY "Allow authenticated read enforcement_procedures"
ON public.enforcement_procedures FOR SELECT
TO authenticated USING (true);

CREATE POLICY "Allow authenticated read county_sheriff_info"
ON public.county_sheriff_info FOR SELECT
TO authenticated USING (true);

CREATE POLICY "Allow authenticated read ai_document_prompts"
ON public.ai_document_prompts FOR SELECT
TO authenticated USING (true);

-- Admin write policies using user_roles table
CREATE POLICY "Allow admin write state_enforcement_rules"
ON public.state_enforcement_rules FOR ALL
TO authenticated USING (
  EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Allow admin write enforcement_forms"
ON public.enforcement_forms FOR ALL
TO authenticated USING (
  EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Allow admin write enforcement_procedures"
ON public.enforcement_procedures FOR ALL
TO authenticated USING (
  EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Allow admin write county_sheriff_info"
ON public.county_sheriff_info FOR ALL
TO authenticated USING (
  EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Allow admin write ai_document_prompts"
ON public.ai_document_prompts FOR ALL
TO authenticated USING (
  EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

-- Create indexes for performance
CREATE INDEX idx_state_enforcement_rules_state ON public.state_enforcement_rules(state_code);
CREATE INDEX idx_state_enforcement_rules_category ON public.state_enforcement_rules(rule_category);
CREATE INDEX idx_enforcement_forms_state ON public.enforcement_forms(state_code);
CREATE INDEX idx_enforcement_forms_category ON public.enforcement_forms(form_category);
CREATE INDEX idx_enforcement_procedures_state_type ON public.enforcement_procedures(state_code, enforcement_type);
CREATE INDEX idx_county_sheriff_info_state ON public.county_sheriff_info(state_code);
CREATE INDEX idx_ai_document_prompts_state ON public.ai_document_prompts(state_code);

-- Create storage bucket for enforcement form PDFs
INSERT INTO storage.buckets (id, name, public)
VALUES ('enforcement-forms', 'enforcement-forms', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for enforcement forms bucket
CREATE POLICY "Allow authenticated read enforcement-forms"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'enforcement-forms');

CREATE POLICY "Allow admin upload enforcement-forms"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'enforcement-forms' AND
  EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Allow admin delete enforcement-forms"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'enforcement-forms' AND
  EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
);