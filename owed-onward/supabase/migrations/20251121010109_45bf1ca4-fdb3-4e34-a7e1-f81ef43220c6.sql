-- Add cost recovery type to case_costs table
ALTER TABLE case_costs 
ADD COLUMN IF NOT EXISTS cost_recovery_type text DEFAULT 'recoverable';

-- Add check constraint for valid values
ALTER TABLE case_costs
ADD CONSTRAINT cost_recovery_type_check 
CHECK (cost_recovery_type IN ('jrs_reimbursement', 'client_billable', 'recoverable'));

-- Add comment explaining the types
COMMENT ON COLUMN case_costs.cost_recovery_type IS 
'Cost recovery type: jrs_reimbursement (court fees, 100% back to JRS), client_billable (research fees, billed to client at markup), recoverable (legacy recoverable costs)';

-- Migrate existing data based on billable flags
UPDATE case_costs
SET cost_recovery_type = CASE
  WHEN billable_to_debtor = true AND cost_type IN ('filing_fee', 'sheriff_fee', 'court_fee', 'service_fee') THEN 'jrs_reimbursement'
  WHEN billable_to_debtor = false AND cost_type IN ('skip_tracing', 'research', 'tlo', 'database_search') THEN 'client_billable'
  ELSE 'recoverable'
END
WHERE cost_recovery_type = 'recoverable';