-- Fix misclassified cost catalog items
-- These are research/API/skip trace services that cannot be added to judgment
-- They should be internal_only (reimbursed after recoverable costs, before commission)

UPDATE cost_catalog 
SET cost_type = 'internal_only',
    bill_to_debtor_cents = 0,
    updated_at = NOW()
WHERE name IN (
  'OSINT Address Search',
  'OSINT Employment Search', 
  'OSINT Social Media Search',
  'Court/Sheriff Lookup',
  'Manual Accurint Entry',
  'Work Number Lookup',
  'Work Number Verification'
)
AND cost_type = 'debtor_recoverable';