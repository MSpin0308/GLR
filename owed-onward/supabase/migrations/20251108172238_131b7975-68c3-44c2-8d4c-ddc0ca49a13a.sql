-- Add contract workflow statuses to case_status enum
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'contract_pending';
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'contract_signed';

-- Add comment explaining the workflow
COMMENT ON TYPE case_status IS 'Case workflow: pending_review → contract_pending → contract_signed → active → settled/closed/dormant/legal_action/rejected';