-- Phase 1: Database Schema Enhancements for Partner Program

-- 1.1 Add Industry Tracking and Partner Fields to Organizations
ALTER TABLE public.organizations 
ADD COLUMN IF NOT EXISTS industry_type TEXT CHECK (industry_type IN (
  'law_firm',
  'landlord',
  'property_management',
  'medical',
  'contractor',
  'small_business',
  'lender',
  'government',
  'judgment_investor',
  'other'
)),
ADD COLUMN IF NOT EXISTS is_partner BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS partner_activated_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS referral_commission_rate NUMERIC(5,2);

-- Create index for partner queries
CREATE INDEX IF NOT EXISTS idx_organizations_partner ON public.organizations(is_partner, industry_type);

-- Generate referral codes for existing master agreement orgs
UPDATE public.organizations 
SET 
  is_partner = TRUE,
  referral_code = UPPER(SUBSTRING(MD5(id::TEXT) FROM 1 FOR 8))
WHERE contract_type = 'master_agreement' 
AND referral_code IS NULL;

-- 1.2 Create Partner Referrals Tracking Table
CREATE TABLE IF NOT EXISTS public.partner_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  referred_organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  referral_code TEXT NOT NULL,
  referred_email TEXT NOT NULL,
  referred_name TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'converted', 'active', 'inactive')),
  case_id UUID REFERENCES public.cases(id) ON DELETE SET NULL,
  commission_earned NUMERIC(12,2) DEFAULT 0,
  commission_paid NUMERIC(12,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  converted_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'::JSONB
);

CREATE INDEX IF NOT EXISTS idx_partner_referrals_partner ON public.partner_referrals(partner_organization_id);
CREATE INDEX IF NOT EXISTS idx_partner_referrals_code ON public.partner_referrals(referral_code);
CREATE INDEX IF NOT EXISTS idx_partner_referrals_status ON public.partner_referrals(status);

ALTER TABLE public.partner_referrals ENABLE ROW LEVEL SECURITY;

-- RLS: Partners can see their own referrals
CREATE POLICY "Partners can view their referrals" ON public.partner_referrals
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.organization_id = partner_organization_id
      AND om.user_id = auth.uid()
    )
  );

-- Admins can see all
CREATE POLICY "Admins can manage referrals" ON public.partner_referrals
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- 1.3 Create Industry-Specific Pricing Table
CREATE TABLE IF NOT EXISTS public.industry_pricing_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  industry_type TEXT NOT NULL,
  tier_name TEXT NOT NULL,
  tier_min INT NOT NULL DEFAULT 0,
  tier_max INT,
  commission_rate NUMERIC(5,2) NOT NULL,
  referral_commission_rate NUMERIC(5,2),
  perks JSONB DEFAULT '[]'::JSONB,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_industry_pricing_industry ON public.industry_pricing_tiers(industry_type, is_active);

ALTER TABLE public.industry_pricing_tiers ENABLE ROW LEVEL SECURITY;

-- RLS: Admins can manage industry pricing
CREATE POLICY "Admins can manage industry pricing" ON public.industry_pricing_tiers
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- All authenticated users can view active pricing
CREATE POLICY "View active industry pricing" ON public.industry_pricing_tiers
  FOR SELECT USING (is_active = TRUE);

-- Insert example industry-specific tiers
INSERT INTO public.industry_pricing_tiers (industry_type, tier_name, tier_min, tier_max, commission_rate, referral_commission_rate, perks) VALUES
('law_firm', 'Law Firm Bronze', 0, 10, 35.00, 5.00, '["Priority Review", "Bar-Compliant Contracts"]'::JSONB),
('law_firm', 'Law Firm Silver', 11, 25, 40.00, 7.50, '["Dedicated Account Manager", "API Access", "Custom Reporting"]'::JSONB),
('law_firm', 'Law Firm Gold', 26, NULL, 45.00, 10.00, '["White Label Portal", "Volume Discounts", "Early Payment"]'::JSONB),

('landlord', 'Landlord Starter', 0, 20, 30.00, 3.00, '["Bulk Upload", "Tenant Screening Integration"]'::JSONB),
('landlord', 'Landlord Pro', 21, 50, 35.00, 5.00, '["Automated Rent Recovery", "Property Management Dashboard"]'::JSONB),
('landlord', 'Landlord Enterprise', 51, NULL, 40.00, 7.50, '["White Label", "API Integration", "Dedicated Support"]'::JSONB),

('medical', 'Medical Basic', 0, 15, 32.00, 4.00, '["HIPAA Compliance", "Insurance Coordination"]'::JSONB),
('medical', 'Medical Advanced', 16, 40, 37.00, 6.00, '["EHR Integration", "Priority Processing"]'::JSONB),
('medical', 'Medical Premium', 41, NULL, 42.00, 8.00, '["White Label", "Dedicated Team", "Volume Pricing"]'::JSONB),

('contractor', 'Contractor Basic', 0, 15, 30.00, 3.00, '["Lien Filing Automation", "Payment Tracking"]'::JSONB),
('contractor', 'Contractor Pro', 16, 40, 35.00, 5.00, '["Progress Payment Monitoring", "Multi-Project Dashboard"]'::JSONB),
('contractor', 'Contractor Enterprise', 41, NULL, 40.00, 7.50, '["White Label", "Contract Upload Automation", "Retainage Tracking"]'::JSONB),

('small_business', 'Small Business Starter', 0, 10, 28.00, 2.50, '["Simple Case Management", "Quick Submission"]'::JSONB),
('small_business', 'Small Business Growth', 11, 30, 33.00, 4.00, '["Batch Upload", "Reporting Dashboard"]'::JSONB),
('small_business', 'Small Business Enterprise', 31, NULL, 38.00, 6.00, '["White Label", "API Integration", "Dedicated Support"]'::JSONB),

('lender', 'Lender Basic', 0, 25, 32.00, 4.00, '["Loan Portfolio Management", "Automated Filing"]'::JSONB),
('lender', 'Lender Advanced', 26, 75, 37.00, 6.00, '["Multi-State Filing", "Collateral Tracking"]'::JSONB),
('lender', 'Lender Enterprise', 76, NULL, 42.00, 8.00, '["White Label", "Loan System Integration", "Volume Pricing"]'::JSONB)
ON CONFLICT DO NOTHING;