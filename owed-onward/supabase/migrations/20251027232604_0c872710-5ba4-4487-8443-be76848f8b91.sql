-- ============================================
-- PHASE 6: Document Engine Foundation Schema
-- ============================================

-- 1.1: Create document_templates table
CREATE TABLE public.document_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- 'letter', 'contract', 'form', 'levy_packet'
  document_type TEXT NOT NULL,
  template_file_path TEXT NOT NULL,
  description TEXT,
  merge_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
  requires_notary BOOLEAN DEFAULT false,
  michigan_specific BOOLEAN DEFAULT true,
  is_active BOOLEAN DEFAULT true,
  version INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_document_templates_category ON document_templates(category);
CREATE INDEX idx_document_templates_type ON document_templates(document_type);
CREATE INDEX idx_document_templates_active ON document_templates(is_active);

-- 1.1: Create debtor_assets table
CREATE TABLE public.debtor_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  asset_type TEXT NOT NULL,
  description TEXT NOT NULL,
  estimated_value NUMERIC(12,2),
  priority_score INTEGER DEFAULT 0,
  employer_name TEXT,
  employer_address TEXT,
  income_frequency TEXT,
  estimated_income NUMERIC(10,2),
  bank_name TEXT,
  account_number_last4 TEXT,
  account_type TEXT,
  property_address TEXT,
  is_dwelling BOOLEAN DEFAULT false,
  is_business_property BOOLEAN DEFAULT false,
  verified BOOLEAN DEFAULT false,
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES auth.users(id),
  exempt BOOLEAN DEFAULT false,
  exemption_reason TEXT,
  notes TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_debtor_assets_case ON debtor_assets(case_id);
CREATE INDEX idx_debtor_assets_type ON debtor_assets(asset_type);
CREATE INDEX idx_debtor_assets_priority ON debtor_assets(priority_score DESC);

-- 1.1: Create enforcement_actions table
CREATE TABLE public.enforcement_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  asset_id UUID REFERENCES debtor_assets(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  filed_at TIMESTAMPTZ,
  filing_reference TEXT,
  served_at TIMESTAMPTZ,
  levy_amount NUMERIC(12,2),
  garnishment_percent NUMERIC(5,2),
  start_date DATE,
  end_date DATE,
  duration_hours INTEGER,
  amount_collected NUMERIC(12,2) DEFAULT 0,
  costs_incurred NUMERIC(10,2) DEFAULT 0,
  completed_at TIMESTAMPTZ,
  outcome TEXT,
  outcome_notes TEXT,
  notes TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  assigned_to UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_enforcement_actions_case ON enforcement_actions(case_id);
CREATE INDEX idx_enforcement_actions_status ON enforcement_actions(status);
CREATE INDEX idx_enforcement_actions_type ON enforcement_actions(action_type);

-- 1.1: Create letter_campaigns table
CREATE TABLE public.letter_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  template_id UUID NOT NULL REFERENCES document_templates(id),
  sequence_position INTEGER NOT NULL,
  trigger_condition TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  scheduled_date DATE,
  sent_at TIMESTAMPTZ,
  document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMPTZ,
  skip_reason TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_letter_campaigns_case ON letter_campaigns(case_id);
CREATE INDEX idx_letter_campaigns_status ON letter_campaigns(status);
CREATE INDEX idx_letter_campaigns_scheduled ON letter_campaigns(scheduled_date);

-- 1.2: Add columns to cases table
ALTER TABLE cases
ADD COLUMN assignment_type TEXT CHECK (assignment_type IN ('contingency', 'outright')),
ADD COLUMN purchase_amount NUMERIC(12,2),
ADD COLUMN finance_charge_rate NUMERIC(5,4),
ADD COLUMN outright_purchase_price NUMERIC(12,2),
ADD COLUMN enforcement_completion_date DATE,
ADD COLUMN is_deceased_creditor BOOLEAN DEFAULT false,
ADD COLUMN creditor_representative_name TEXT,
ADD COLUMN creditor_representative_title TEXT;

-- 1.2: Add columns to documents table
ALTER TABLE documents
ADD COLUMN template_id UUID REFERENCES document_templates(id),
ADD COLUMN merge_data JSONB DEFAULT '{}'::jsonb,
ADD COLUMN generated_at TIMESTAMPTZ,
ADD COLUMN generation_method TEXT DEFAULT 'manual';

-- Create updated_at triggers
CREATE TRIGGER update_document_templates_updated_at
BEFORE UPDATE ON document_templates
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_debtor_assets_updated_at
BEFORE UPDATE ON debtor_assets
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_enforcement_actions_updated_at
BEFORE UPDATE ON enforcement_actions
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_letter_campaigns_updated_at
BEFORE UPDATE ON letter_campaigns
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- 1.3: RLS Policies for document_templates
ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated users can view templates"
  ON document_templates FOR SELECT
  USING (is_active = true AND auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage templates"
  ON document_templates FOR ALL
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Staff can manage templates"
  ON document_templates FOR ALL
  USING (has_role(auth.uid(), 'staff'));

-- 1.3: RLS Policies for debtor_assets
ALTER TABLE debtor_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View assets by case access"
  ON debtor_assets FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = debtor_assets.case_id
      AND (
        cases.creditor_id = auth.uid()
        OR cases.debtor_id = auth.uid()
        OR has_role(auth.uid(), 'staff')
        OR has_role(auth.uid(), 'admin')
      )
    )
  );

CREATE POLICY "Staff can manage assets"
  ON debtor_assets FOR ALL
  USING (has_role(auth.uid(), 'staff') OR has_role(auth.uid(), 'admin'));

-- 1.3: RLS Policies for enforcement_actions
ALTER TABLE enforcement_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View enforcement by case access"
  ON enforcement_actions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = enforcement_actions.case_id
      AND (
        cases.creditor_id = auth.uid()
        OR has_role(auth.uid(), 'staff')
        OR has_role(auth.uid(), 'admin')
      )
    )
  );

CREATE POLICY "Staff can manage enforcement"
  ON enforcement_actions FOR ALL
  USING (has_role(auth.uid(), 'staff') OR has_role(auth.uid(), 'admin'));

-- 1.3: RLS Policies for letter_campaigns
ALTER TABLE letter_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View campaigns by case access"
  ON letter_campaigns FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = letter_campaigns.case_id
      AND (
        cases.creditor_id = auth.uid()
        OR has_role(auth.uid(), 'staff')
        OR has_role(auth.uid(), 'admin')
      )
    )
  );

CREATE POLICY "Staff can manage campaigns"
  ON letter_campaigns FOR ALL
  USING (has_role(auth.uid(), 'staff') OR has_role(auth.uid(), 'admin'));

-- Create storage bucket for templates
INSERT INTO storage.buckets (id, name, public)
VALUES ('document-templates', 'document-templates', false)
ON CONFLICT (id) DO NOTHING;

-- RLS for templates bucket
CREATE POLICY "Admins can upload templates"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'document-templates' 
  AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'staff'))
);

CREATE POLICY "All authenticated can view templates"
ON storage.objects FOR SELECT
USING (bucket_id = 'document-templates' AND auth.uid() IS NOT NULL);

-- Seed 11 letter templates
INSERT INTO document_templates (name, category, document_type, description, merge_fields, requires_notary, template_file_path) VALUES
('Address Verification Letter', 'letter', 'correspondence', 'Request debtor confirm current address', 
  '["case_number", "debtor_name", "debtor_address", "company_name", "staff_name", "today_date"]'::jsonb, 
  false, 'templates/letters/address_verification.docx'),

('Agreement Follow-Up Letter', 'letter', 'correspondence', 'Follow up on payment plan agreement', 
  '["case_number", "debtor_name", "payment_plan_amount", "payment_due_date", "current_balance_total", "company_phone"]'::jsonb, 
  false, 'templates/letters/agreement_followup.docx'),

('Payment Plan Agreement Letter', 'letter', 'agreement', 'Formalize payment plan terms', 
  '["case_number", "debtor_name", "original_judgment_amount", "current_balance_total", "payment_plan_amount", "payment_plan_frequency", "company_name"]'::jsonb, 
  false, 'templates/letters/payment_plan_agreement.docx'),

('Business Demand Letter', 'letter', 'demand', 'Demand letter for business debtors', 
  '["case_number", "debtor_name", "court_name", "judgment_date", "current_balance_total", "30_days_from_today", "company_name"]'::jsonb, 
  false, 'templates/letters/business_demand.docx'),

('Garnishment Non-Compliance Letter', 'letter', 'legal_notice', 'Notice of garnishment order violation', 
  '["case_number", "debtor_name", "debtor_employer", "garnishment_end_date", "court_name", "company_name"]'::jsonb, 
  false, 'templates/letters/garnishment_noncompliance.docx'),

('Debtor Notification Letter 1', 'letter', 'notification', 'Initial notice to debtor of assignment', 
  '["case_number", "debtor_name", "creditor_name", "original_judgment_amount", "current_balance_total", "company_name", "company_phone", "assignment_date"]'::jsonb, 
  false, 'templates/letters/debtor_notification_1.docx'),

('Debtor Notification Letter 2', 'letter', 'notification', 'Second notice with enforcement warning', 
  '["case_number", "debtor_name", "current_balance_total", "days_since_payment", "company_phone", "30_days_from_today"]'::jsonb, 
  false, 'templates/letters/debtor_notification_2.docx'),

('Levy Notice (30-Day Warning)', 'letter', 'legal_notice', 'Required 30-day notice before levy action', 
  '["case_number", "debtor_name", "current_balance_total", "levy_effective_date", "court_name", "company_name"]'::jsonb, 
  true, 'templates/letters/levy_notice_30day.docx'),

('Property Owner Info Request', 'letter', 'correspondence', 'Request property owner information for address verification', 
  '["case_number", "debtor_name", "debtor_address", "company_name", "staff_name"]'::jsonb, 
  false, 'templates/letters/property_owner_request.docx'),

('Solicitation Letter - Individual', 'letter', 'marketing', 'Creditor acquisition letter for individuals', 
  '["company_name", "company_phone", "company_email"]'::jsonb, 
  false, 'templates/letters/solicitation_individual.docx'),

('Solicitation Letter - Business', 'letter', 'marketing', 'Creditor acquisition letter for businesses', 
  '["company_name", "company_phone", "company_email"]'::jsonb, 
  false, 'templates/letters/solicitation_business.docx');