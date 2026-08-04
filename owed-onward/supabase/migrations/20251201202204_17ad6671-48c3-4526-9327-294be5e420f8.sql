-- Phase 2: Create Verification Scoring Engine
-- This table tracks debtor verification scores for both individuals and businesses

CREATE TABLE debtor_verification_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID REFERENCES cases(id) NOT NULL UNIQUE,
  
  -- Individual Debtor Scores (0-100 each)
  address_score INTEGER DEFAULT 0 CHECK (address_score BETWEEN 0 AND 100),
  employment_score INTEGER DEFAULT 0 CHECK (employment_score BETWEEN 0 AND 100),
  asset_score INTEGER DEFAULT 0 CHECK (asset_score BETWEEN 0 AND 100),
  identity_score INTEGER DEFAULT 0 CHECK (identity_score BETWEEN 0 AND 100),
  
  -- Business Debtor Scores (0-100 each)
  corporate_score INTEGER DEFAULT 0 CHECK (corporate_score BETWEEN 0 AND 100),
  ucc_score INTEGER DEFAULT 0 CHECK (ucc_score BETWEEN 0 AND 100),
  business_asset_score INTEGER DEFAULT 0 CHECK (business_asset_score BETWEEN 0 AND 100),
  
  -- Overall Composite Score (0-100)
  composite_score INTEGER DEFAULT 0 CHECK (composite_score BETWEEN 0 AND 100),
  
  -- Confidence Level
  confidence_level TEXT DEFAULT 'pending' CHECK (confidence_level IN ('pending', 'low', 'medium', 'high', 'verified')),
  
  -- Tier Recommendation
  tier_recommendation TEXT DEFAULT 'tier_1' CHECK (tier_recommendation IN ('tier_1', 'tier_2', 'tier_3')),
  
  -- Detailed Breakdown (JSON with component scores and reasoning)
  scoring_breakdown JSONB DEFAULT '{}'::jsonb,
  
  -- Timestamps
  last_calculated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for fast case lookups
CREATE INDEX idx_verification_scores_case_id ON debtor_verification_scores(case_id);

-- Enable RLS
ALTER TABLE debtor_verification_scores ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Staff can view all verification scores"
  ON debtor_verification_scores
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'staff')
    )
  );

CREATE POLICY "Staff can manage verification scores"
  ON debtor_verification_scores
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role IN ('admin', 'staff')
    )
  );

CREATE POLICY "Creditors can view scores for their cases"
  ON debtor_verification_scores
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = debtor_verification_scores.case_id
      AND cases.creditor_id = auth.uid()
    )
  );

-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_verification_scores_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
CREATE TRIGGER update_verification_scores_updated_at_trigger
  BEFORE UPDATE ON debtor_verification_scores
  FOR EACH ROW
  EXECUTE FUNCTION update_verification_scores_updated_at();