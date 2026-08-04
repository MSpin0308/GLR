-- Add partner contract document types to the enum
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'referral_agreement';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'master_agreement';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'partner_contract';