-- Phase 1: Database Schema Updates for Intake & Onboarding Flow

-- Add account_status enum type
DO $$ BEGIN
  CREATE TYPE account_status AS ENUM ('new_signup', 'pending_submission', 'onboarding', 'active');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Add source_type enum type
DO $$ BEGIN
  CREATE TYPE source_type AS ENUM ('direct_signup', 'lead_conversion', 'partner_referral', 'manual');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Add new columns to organizations table
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS account_status account_status DEFAULT 'new_signup',
ADD COLUMN IF NOT EXISTS source_type source_type DEFAULT 'direct_signup',
ADD COLUMN IF NOT EXISTS source_lead_id UUID REFERENCES leads(id),
ADD COLUMN IF NOT EXISTS activated_at TIMESTAMP WITH TIME ZONE;

-- Add onboarding_stage to cases if not exists (for tracking pipeline stages)
DO $$ BEGIN
  ALTER TABLE cases ADD COLUMN onboarding_stage TEXT DEFAULT 'pending_review';
EXCEPTION
  WHEN duplicate_column THEN null;
END $$;

-- Create index for faster queries on new columns
CREATE INDEX IF NOT EXISTS idx_organizations_account_status ON organizations(account_status);
CREATE INDEX IF NOT EXISTS idx_cases_onboarding_stage ON cases(onboarding_stage);

-- Update existing organizations based on their case status
UPDATE organizations o
SET account_status = 'active',
    activated_at = COALESCE(
      (SELECT MIN(c.approved_at) FROM cases c WHERE c.organization_id = o.id AND c.status = 'active'),
      o.created_at
    )
WHERE EXISTS (
  SELECT 1 FROM cases c 
  WHERE c.organization_id = o.id 
  AND c.status = 'active'
);

-- Set onboarding for orgs with cases in contract/notarization stages
UPDATE organizations o
SET account_status = 'onboarding'
WHERE account_status = 'new_signup'
AND EXISTS (
  SELECT 1 FROM cases c 
  WHERE c.organization_id = o.id 
  AND c.status IN ('contract_pending', 'contract_signed', 'awaiting_notarization', 'notarization_uploaded', 'awaiting_mailed_notarization', 'acknowledgment_pending')
);

-- Set pending_submission for orgs with cases submitted but not yet in contract stage
UPDATE organizations o
SET account_status = 'pending_submission'
WHERE account_status = 'new_signup'
AND EXISTS (
  SELECT 1 FROM cases c 
  WHERE c.organization_id = o.id 
  AND c.status IN ('pending_review', 'contract_review')
);