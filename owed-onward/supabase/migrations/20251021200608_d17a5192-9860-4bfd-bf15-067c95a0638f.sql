-- Phase 1: Complete Schema Updates with Encryption
-- ============================================================

-- Enable pgcrypto extension for encryption
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Step 1: Enum Updates
-- ============================================================

-- Add 'rejected' to case_status
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid WHERE t.typname = 'case_status' AND e.enumlabel = 'rejected') THEN
    ALTER TYPE public.case_status ADD VALUE 'rejected';
  END IF;
END $$;

-- Create new enums for Phase 1
DO $$ BEGIN
  CREATE TYPE public.rate_type AS ENUM ('fixed', 'variable', 'prime_plus');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.compounding_type AS ENUM ('none', 'daily', 'monthly', 'annual');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_source AS ENUM ('debtor_card', 'ach', 'employer', 'court');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.pay_frequency AS ENUM ('weekly', 'biweekly', 'monthly');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.notary_status AS ENUM ('n/a', 'required', 'completed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.filing_status AS ENUM ('draft', 'pending', 'submitted', 'accepted', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Extend document_type enum with new values
DO $$ BEGIN
  ALTER TYPE public.document_type ADD VALUE IF NOT EXISTS 'assignment_of_judgment';
  ALTER TYPE public.document_type ADD VALUE IF NOT EXISTS 'acknowledgment_of_assignment';
  ALTER TYPE public.document_type ADD VALUE IF NOT EXISTS 'garnishment_packet';
  ALTER TYPE public.document_type ADD VALUE IF NOT EXISTS 'levy_packet';
  ALTER TYPE public.document_type ADD VALUE IF NOT EXISTS 'w9_form';
  ALTER TYPE public.document_type ADD VALUE IF NOT EXISTS 'settlement_agreement';
EXCEPTION
  WHEN others THEN NULL;
END $$;

-- Step 2: Restructure pricing_plans Table
-- ============================================================

-- Drop old pricing_plans (safe - only seed data)
DROP TABLE IF EXISTS public.pricing_plans CASCADE;

-- Create new tiered pricing_plans
CREATE TABLE public.pricing_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  share_percent DECIMAL(5,2) NOT NULL,
  tier_min INTEGER NOT NULL,
  tier_max INTEGER,
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT check_tier_range CHECK (tier_min >= 1 AND (tier_max IS NULL OR tier_max >= tier_min))
);

-- Enable RLS
ALTER TABLE public.pricing_plans ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "All authenticated users can view pricing plans" ON public.pricing_plans
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage pricing plans" ON public.pricing_plans
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Trigger
CREATE TRIGGER update_pricing_plans_updated_at BEFORE UPDATE ON public.pricing_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed tiered pricing plans
INSERT INTO public.pricing_plans (name, share_percent, tier_min, tier_max, effective_date)
VALUES 
  ('Base50', 50.00, 1, 4, '2024-01-01'),
  ('Tier45', 45.00, 5, 9, '2024-01-01'),
  ('Tier40', 40.00, 10, 24, '2024-01-01'),
  ('Tier35', 35.00, 25, NULL, '2024-01-01');

-- Step 3: Extend interest_rules Table
-- ============================================================

ALTER TABLE public.interest_rules
  ADD COLUMN IF NOT EXISTS jurisdiction TEXT,
  ADD COLUMN IF NOT EXISTS rate_type rate_type DEFAULT 'fixed',
  ADD COLUMN IF NOT EXISTS rate_value DECIMAL(5,2),
  ADD COLUMN IF NOT EXISTS compounding compounding_type DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS effective_start DATE DEFAULT '2010-01-01',
  ADD COLUMN IF NOT EXISTS effective_end DATE,
  ADD COLUMN IF NOT EXISTS interest_on_costs_allowed BOOLEAN DEFAULT FALSE;

-- Migrate existing data
UPDATE public.interest_rules 
SET 
  jurisdiction = state,
  rate_value = annual_rate,
  compounding = CASE 
    WHEN compound_frequency = 'simple' THEN 'none'::compounding_type
    ELSE 'none'::compounding_type
  END
WHERE jurisdiction IS NULL;

-- Add Michigan interest rule (5th entry)
INSERT INTO public.interest_rules 
  (state, jurisdiction, annual_rate, rate_type, rate_value, compounding, effective_start, interest_on_costs_allowed, is_active, notes)
VALUES 
  ('MI', 'Michigan', 5.00, 'fixed', 5.00, 'none', '2010-01-01', FALSE, TRUE, 
   'Michigan judgment interest: 5% simple annual, no compounding, effective 2010+')
ON CONFLICT DO NOTHING;

-- Step 4: Extend Existing Tables
-- ============================================================

-- Cases: Add pricing snapshot + tags + interest clause
ALTER TABLE public.cases
  ADD COLUMN IF NOT EXISTS pricing_plan_id UUID REFERENCES public.pricing_plans(id),
  ADD COLUMN IF NOT EXISTS commission_rate_snapshot DECIMAL(5,2),
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS written_interest_clause_text TEXT;

-- Organizations: Add EIN, W9, bank token (encrypted)
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS ein_ssn BYTEA,
  ADD COLUMN IF NOT EXISTS w9_file_id UUID,
  ADD COLUMN IF NOT EXISTS payout_bank_token BYTEA;

-- Profiles: Add MFA and KYC
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS kyc_status TEXT DEFAULT 'pending';

-- Payments: Add source, gross/fee/net, reconciliation
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS source payment_source,
  ADD COLUMN IF NOT EXISTS gross_cents BIGINT,
  ADD COLUMN IF NOT EXISTS fee_cents BIGINT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS net_cents BIGINT,
  ADD COLUMN IF NOT EXISTS reconciliation_status TEXT DEFAULT 'pending';

-- Update existing amount to gross_cents if not set
UPDATE public.payments 
SET gross_cents = (amount * 100)::BIGINT,
    net_cents = (amount * 100)::BIGINT
WHERE gross_cents IS NULL AND amount IS NOT NULL;

-- Payment Plans: Add frequency, missed policy, autopay
ALTER TABLE public.payment_plans
  ADD COLUMN IF NOT EXISTS pay_frequency pay_frequency DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS missed_policy TEXT,
  ADD COLUMN IF NOT EXISTS autopay BOOLEAN DEFAULT FALSE;

-- Documents: Add notarization fields
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS requires_notary BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS notary_status notary_status DEFAULT 'n/a',
  ADD COLUMN IF NOT EXISTS notary_meta JSONB;

-- Step 5: Create New Tables
-- ============================================================

-- A. cost_catalog Table
CREATE TABLE IF NOT EXISTS public.cost_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  default_amount_cents BIGINT NOT NULL,
  recoverable BOOLEAN NOT NULL DEFAULT TRUE,
  jurisdiction_overrides JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.cost_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated users can view cost catalog" ON public.cost_catalog
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage cost catalog" ON public.cost_catalog
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_cost_catalog_updated_at BEFORE UPDATE ON public.cost_catalog
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed cost catalog
INSERT INTO public.cost_catalog (name, default_amount_cents, recoverable, jurisdiction_overrides)
VALUES 
  ('Filing Fee', 7500, TRUE, '{"MI": 7500, "CA": 8000}'::jsonb),
  ('Service of Process', 3500, TRUE, NULL),
  ('Skip Trace Research', 2500, FALSE, NULL)
ON CONFLICT DO NOTHING;

-- B. payouts Table
CREATE TABLE IF NOT EXISTS public.payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  total_gross_cents BIGINT NOT NULL DEFAULT 0,
  costs_total_cents BIGINT NOT NULL DEFAULT 0,
  creditor_share_cents BIGINT NOT NULL DEFAULT 0,
  company_share_cents BIGINT NOT NULL DEFAULT 0,
  ach_batch_id TEXT,
  tax_year INTEGER,
  finalized BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payouts_organization_id ON public.payouts(organization_id);
CREATE INDEX IF NOT EXISTS idx_payouts_period ON public.payouts(period_start, period_end);

ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Creditors can view own payouts" ON public.payouts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.organization_members
      WHERE organization_id = payouts.organization_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Staff can view all payouts" ON public.payouts
  FOR SELECT USING (public.has_role(auth.uid(), 'staff'::app_role));

CREATE POLICY "Admins can manage payouts" ON public.payouts
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can manage payouts" ON public.payouts
  FOR ALL USING (public.has_role(auth.uid(), 'staff'::app_role));

CREATE TRIGGER update_payouts_updated_at BEFORE UPDATE ON public.payouts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- C. garnishments Table (Phase 2 stub)
CREATE TABLE IF NOT EXISTS public.garnishments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  employer_name TEXT,
  cap_percent DECIMAL(5,2),
  pay_frequency pay_frequency DEFAULT 'biweekly',
  status TEXT DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_garnishments_case_id ON public.garnishments(case_id);

ALTER TABLE public.garnishments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View garnishments by case access" ON public.garnishments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.cases 
      WHERE id = garnishments.case_id 
      AND (
        creditor_id = auth.uid() OR 
        debtor_id = auth.uid() OR
        public.has_role(auth.uid(), 'staff'::app_role) OR
        public.has_role(auth.uid(), 'admin'::app_role)
      )
    )
  );

CREATE POLICY "Staff can manage garnishments" ON public.garnishments
  FOR ALL USING (public.has_role(auth.uid(), 'staff'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

-- D. skip_traces Table (Phase 2 stub)
CREATE TABLE IF NOT EXISTS public.skip_traces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending',
  results_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skip_traces_case_id ON public.skip_traces(case_id);

ALTER TABLE public.skip_traces ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View skip traces by case access" ON public.skip_traces
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.cases 
      WHERE id = skip_traces.case_id 
      AND (
        creditor_id = auth.uid() OR
        public.has_role(auth.uid(), 'staff'::app_role) OR
        public.has_role(auth.uid(), 'admin'::app_role)
      )
    )
  );

CREATE POLICY "Staff can manage skip traces" ON public.skip_traces
  FOR ALL USING (public.has_role(auth.uid(), 'staff'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_skip_traces_updated_at BEFORE UPDATE ON public.skip_traces
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- E. filing_jobs Table (E-filing stub)
CREATE TABLE IF NOT EXISTS public.filing_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  jurisdiction TEXT NOT NULL,
  filing_type TEXT NOT NULL,
  status filing_status DEFAULT 'draft',
  submitted_at TIMESTAMPTZ,
  external_ref TEXT,
  payload_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_filing_jobs_case_id ON public.filing_jobs(case_id);
CREATE INDEX IF NOT EXISTS idx_filing_jobs_status ON public.filing_jobs(status);

ALTER TABLE public.filing_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view filing jobs" ON public.filing_jobs
  FOR SELECT USING (public.has_role(auth.uid(), 'staff'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can manage filing jobs" ON public.filing_jobs
  FOR ALL USING (public.has_role(auth.uid(), 'staff'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_filing_jobs_updated_at BEFORE UPDATE ON public.filing_jobs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Step 6: Encryption Helper Functions
-- ============================================================

-- Encrypt sensitive data function
CREATE OR REPLACE FUNCTION public.encrypt_field(plaintext TEXT)
RETURNS BYTEA
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  encryption_key TEXT;
BEGIN
  -- Get encryption key from environment (to be set in Lovable Secrets)
  encryption_key := current_setting('app.encryption_key', true);
  
  IF encryption_key IS NULL THEN
    RAISE EXCEPTION 'Encryption key not configured';
  END IF;
  
  RETURN pgp_sym_encrypt(plaintext, encryption_key);
END;
$$;

-- Decrypt sensitive data function with audit logging
CREATE OR REPLACE FUNCTION public.decrypt_field(encrypted_data BYTEA, entity_type TEXT, entity_id UUID, field_name TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  encryption_key TEXT;
  decrypted_value TEXT;
BEGIN
  -- Get encryption key
  encryption_key := current_setting('app.encryption_key', true);
  
  IF encryption_key IS NULL THEN
    RAISE EXCEPTION 'Encryption key not configured';
  END IF;
  
  -- Decrypt
  decrypted_value := pgp_sym_decrypt(encrypted_data, encryption_key);
  
  -- Log decryption to audit_log
  INSERT INTO public.audit_log (user_id, action, entity_type, entity_id, new_values)
  VALUES (
    auth.uid(),
    'decrypt_field',
    entity_type,
    entity_id,
    jsonb_build_object('field_name', field_name, 'accessed_at', NOW())
  );
  
  RETURN decrypted_value;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Decryption failed: %', SQLERRM;
END;
$$;

-- Mask SSN function (show last 4 only)
CREATE OR REPLACE FUNCTION public.mask_ssn(ssn TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF ssn IS NULL OR LENGTH(ssn) < 4 THEN
    RETURN '****';
  END IF;
  RETURN '****' || RIGHT(ssn, 4);
END;
$$;

-- Create masked views for organizations
CREATE OR REPLACE VIEW public.organizations_masked AS
SELECT 
  id,
  name,
  tax_id,
  contact_email,
  contact_phone,
  address_line1,
  address_line2,
  city,
  state,
  zip_code,
  CASE 
    WHEN ein_ssn IS NOT NULL THEN mask_ssn(
      pgp_sym_decrypt(ein_ssn, current_setting('app.encryption_key', true))
    )
    ELSE NULL
  END AS ein_ssn_masked,
  w9_file_id,
  CASE 
    WHEN payout_bank_token IS NOT NULL THEN '****' || RIGHT(
      pgp_sym_decrypt(payout_bank_token, current_setting('app.encryption_key', true)), 4
    )
    ELSE NULL
  END AS payout_bank_token_masked,
  pricing_plan_id,
  created_by,
  created_at,
  updated_at
FROM public.organizations;