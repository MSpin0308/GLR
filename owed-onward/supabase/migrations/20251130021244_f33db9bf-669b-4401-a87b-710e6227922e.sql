-- Add contract_review status for documents pending admin review
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'contract_review';