-- Phase 1: Add Partner Type Distinction to Organizations
ALTER TABLE organizations 
ADD COLUMN partner_type TEXT CHECK (partner_type IN ('client', 'referral', 'both'));

-- Set default for existing partners based on contract_type
UPDATE organizations 
SET partner_type = 'client' 
WHERE contract_type = 'master_agreement' AND partner_type IS NULL;

-- Set partners without master_agreement but with referral code to 'referral'
UPDATE organizations 
SET partner_type = 'referral' 
WHERE contract_type != 'master_agreement' 
  AND referral_code IS NOT NULL 
  AND partner_type IS NULL;

-- Comment for clarity
COMMENT ON COLUMN organizations.partner_type IS 'Type of partner relationship: client (has own judgments), referral (refers others), or both';

-- Create index for faster queries
CREATE INDEX idx_organizations_partner_type ON organizations(partner_type) WHERE partner_type IS NOT NULL;