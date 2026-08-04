-- PHASE 1: Enhanced Cost Tracking & Classification
-- Add new fields to case_costs table
ALTER TABLE case_costs
ADD COLUMN billable_to_debtor BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN billable_category TEXT,
ADD COLUMN state_statute_reference TEXT,
ADD COLUMN included_in_judgment BOOLEAN DEFAULT false,
ADD COLUMN judgment_filing_date DATE;

-- Create enum for cost categories
CREATE TYPE cost_category AS ENUM (
  'court_filing_fee',
  'garnishment_filing_fee',
  'sheriff_levy_fee',
  'process_server_fee',
  'service_fee',
  'copy_fee',
  'motion_fee',
  'judgment_renewal_fee',
  'lien_recording_fee',
  'post_judgment_costs_taxed_by_court',
  'skiptracing',
  'database_search',
  'private_investigator',
  'internal_admin',
  'travel',
  'software_subscription',
  'commission',
  'business_expense'
);

-- Update billable_category to use enum
ALTER TABLE case_costs
ALTER COLUMN billable_category TYPE cost_category USING billable_category::cost_category;

-- Create state_cost_rules table
CREATE TABLE state_cost_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_code TEXT NOT NULL,
  cost_category cost_category NOT NULL,
  is_recoverable_from_debtor BOOLEAN NOT NULL DEFAULT false,
  statute_reference TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(state_code, cost_category)
);

-- Enable RLS on state_cost_rules
ALTER TABLE state_cost_rules ENABLE ROW LEVEL SECURITY;

-- Policy: Admins and staff can manage state cost rules
CREATE POLICY "Admins and staff can manage state cost rules"
ON state_cost_rules
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('admin', 'staff')
  )
);

-- Policy: All authenticated users can view state cost rules
CREATE POLICY "All authenticated users can view state cost rules"
ON state_cost_rules
FOR SELECT
TO authenticated
USING (true);

-- PHASE 3: 90-Day Payment Hold System
-- Create enum for hold status FIRST
CREATE TYPE payment_hold_status AS ENUM (
  'on_hold',
  'released',
  'reversed',
  'bankruptcy_review'
);

-- Add payment hold fields to payments table with correct types
ALTER TABLE payments
ADD COLUMN hold_status payment_hold_status DEFAULT 'on_hold',
ADD COLUMN hold_until_date DATE,
ADD COLUMN released_at TIMESTAMPTZ,
ADD COLUMN reversal_reason TEXT;

-- Update existing payments to have hold dates
UPDATE payments
SET hold_until_date = (payment_date + INTERVAL '90 days')::DATE
WHERE hold_until_date IS NULL;

-- Seed state_cost_rules for all 5 states
-- Michigan (MI)
INSERT INTO state_cost_rules (state_code, cost_category, is_recoverable_from_debtor, statute_reference, notes) VALUES
('MI', 'court_filing_fee', true, 'MCL 600.2401 et seq, MCR 2.625', 'Court filing fees recoverable'),
('MI', 'garnishment_filing_fee', true, 'MCL 600.4001 et seq', 'Garnishment filing fees recoverable'),
('MI', 'sheriff_levy_fee', true, 'MCL 600.6001 et seq', 'Sheriff levy fees recoverable'),
('MI', 'process_server_fee', true, 'MCL 600.2401', 'Process server fees recoverable'),
('MI', 'service_fee', true, 'MCL 600.2401', 'Service fees recoverable'),
('MI', 'copy_fee', true, 'MCL 600.2401', 'Court copy fees recoverable'),
('MI', 'motion_fee', true, 'MCL 600.2401', 'Motion fees recoverable'),
('MI', 'judgment_renewal_fee', true, 'MCL 600.2801', 'Judgment renewal fees recoverable'),
('MI', 'lien_recording_fee', true, 'MCL 600.2801', 'Lien recording fees recoverable'),
('MI', 'post_judgment_costs_taxed_by_court', true, 'MCL 600.2401', 'Court-approved post-judgment costs'),
('MI', 'skiptracing', false, NULL, 'Not recoverable from debtor'),
('MI', 'database_search', false, NULL, 'Not recoverable from debtor'),
('MI', 'private_investigator', false, NULL, 'Not recoverable from debtor'),
('MI', 'internal_admin', false, NULL, 'Not recoverable from debtor'),
('MI', 'travel', false, NULL, 'Not recoverable from debtor'),
('MI', 'software_subscription', false, NULL, 'Not recoverable from debtor'),
('MI', 'commission', false, NULL, 'Not recoverable from debtor'),
('MI', 'business_expense', false, NULL, 'Not recoverable from debtor');

-- Indiana (IN)
INSERT INTO state_cost_rules (state_code, cost_category, is_recoverable_from_debtor, statute_reference, notes) VALUES
('IN', 'court_filing_fee', true, 'Trial Rule 54(D)', 'Court filing fees recoverable'),
('IN', 'garnishment_filing_fee', true, 'IC 34-55-x', 'Garnishment filing fees recoverable'),
('IN', 'sheriff_levy_fee', true, 'IC 34-55-x', 'Sheriff levy fees recoverable'),
('IN', 'process_server_fee', true, 'Trial Rule 54(D)', 'Process server fees recoverable'),
('IN', 'service_fee', true, 'Trial Rule 54(D)', 'Service fees recoverable'),
('IN', 'copy_fee', true, 'Trial Rule 54(D)', 'Court copy fees recoverable'),
('IN', 'motion_fee', true, 'Trial Rule 54(D)', 'Motion fees recoverable'),
('IN', 'judgment_renewal_fee', true, 'IC 34-11-2-12', 'Judgment renewal fees recoverable'),
('IN', 'lien_recording_fee', true, 'IC 34-55-x', 'Lien recording fees recoverable'),
('IN', 'post_judgment_costs_taxed_by_court', true, 'Trial Rule 54(D)', 'Court-approved post-judgment costs'),
('IN', 'skiptracing', false, NULL, 'Not recoverable from debtor'),
('IN', 'database_search', false, NULL, 'Not recoverable from debtor'),
('IN', 'private_investigator', false, NULL, 'Not recoverable from debtor'),
('IN', 'internal_admin', false, NULL, 'Not recoverable from debtor'),
('IN', 'travel', false, NULL, 'Not recoverable from debtor'),
('IN', 'software_subscription', false, NULL, 'Not recoverable from debtor'),
('IN', 'commission', false, NULL, 'Not recoverable from debtor'),
('IN', 'business_expense', false, NULL, 'Not recoverable from debtor');

-- Illinois (IL)
INSERT INTO state_cost_rules (state_code, cost_category, is_recoverable_from_debtor, statute_reference, notes) VALUES
('IL', 'court_filing_fee', true, '735 ILCS 5/5-101 et seq', 'Court filing fees recoverable'),
('IL', 'garnishment_filing_fee', true, '735 ILCS 5/12-701 et seq', 'Garnishment filing fees recoverable'),
('IL', 'sheriff_levy_fee', true, '735 ILCS 5/12-101 et seq', 'Sheriff levy fees recoverable'),
('IL', 'process_server_fee', true, '735 ILCS 5/5-101', 'Process server fees recoverable'),
('IL', 'service_fee', true, '735 ILCS 5/5-101', 'Service fees recoverable'),
('IL', 'copy_fee', true, '735 ILCS 5/5-101', 'Court copy fees recoverable'),
('IL', 'motion_fee', true, '735 ILCS 5/5-101', 'Motion fees recoverable'),
('IL', 'judgment_renewal_fee', true, '735 ILCS 5/12-101', 'Judgment renewal fees recoverable'),
('IL', 'lien_recording_fee', true, '735 ILCS 5/12-101', 'Lien recording fees recoverable'),
('IL', 'post_judgment_costs_taxed_by_court', true, '735 ILCS 5/5-101', 'Court-approved post-judgment costs'),
('IL', 'skiptracing', false, NULL, 'Not recoverable from debtor'),
('IL', 'database_search', false, NULL, 'Not recoverable from debtor'),
('IL', 'private_investigator', false, NULL, 'Not recoverable from debtor'),
('IL', 'internal_admin', false, NULL, 'Not recoverable from debtor'),
('IL', 'travel', false, NULL, 'Not recoverable from debtor'),
('IL', 'software_subscription', false, NULL, 'Not recoverable from debtor'),
('IL', 'commission', false, NULL, 'Not recoverable from debtor'),
('IL', 'business_expense', false, NULL, 'Not recoverable from debtor');

-- Wisconsin (WI)
INSERT INTO state_cost_rules (state_code, cost_category, is_recoverable_from_debtor, statute_reference, notes) VALUES
('WI', 'court_filing_fee', true, 'WS 814.01 et seq, 816.11', 'Court filing fees recoverable'),
('WI', 'garnishment_filing_fee', true, 'WS 815.03 et seq', 'Garnishment filing fees recoverable'),
('WI', 'sheriff_levy_fee', true, 'WS 815.03 et seq', 'Sheriff levy fees recoverable'),
('WI', 'process_server_fee', true, 'WS 814.01', 'Process server fees recoverable'),
('WI', 'service_fee', true, 'WS 814.01', 'Service fees recoverable'),
('WI', 'copy_fee', true, 'WS 814.01', 'Court copy fees recoverable'),
('WI', 'motion_fee', true, 'WS 814.01', 'Motion fees recoverable'),
('WI', 'judgment_renewal_fee', true, 'WS 806.15', 'Judgment renewal fees recoverable'),
('WI', 'lien_recording_fee', true, 'WS 815.03', 'Lien recording fees recoverable'),
('WI', 'post_judgment_costs_taxed_by_court', true, 'WS 814.01', 'Court-approved post-judgment costs'),
('WI', 'skiptracing', false, NULL, 'Not recoverable from debtor'),
('WI', 'database_search', false, NULL, 'Not recoverable from debtor'),
('WI', 'private_investigator', false, NULL, 'Not recoverable from debtor'),
('WI', 'internal_admin', false, NULL, 'Not recoverable from debtor'),
('WI', 'travel', false, NULL, 'Not recoverable from debtor'),
('WI', 'software_subscription', false, NULL, 'Not recoverable from debtor'),
('WI', 'commission', false, NULL, 'Not recoverable from debtor'),
('WI', 'business_expense', false, NULL, 'Not recoverable from debtor');

-- Minnesota (MN)
INSERT INTO state_cost_rules (state_code, cost_category, is_recoverable_from_debtor, statute_reference, notes) VALUES
('MN', 'court_filing_fee', true, 'MS 549.01 et seq, MRCP Rule 54', 'Court filing fees recoverable'),
('MN', 'garnishment_filing_fee', true, 'MS 550.03 et seq', 'Garnishment filing fees recoverable'),
('MN', 'sheriff_levy_fee', true, 'MS 550.03 et seq', 'Sheriff levy fees recoverable'),
('MN', 'process_server_fee', true, 'MS 549.01', 'Process server fees recoverable'),
('MN', 'service_fee', true, 'MS 549.01', 'Service fees recoverable'),
('MN', 'copy_fee', true, 'MS 549.01', 'Court copy fees recoverable'),
('MN', 'motion_fee', true, 'MS 549.01', 'Motion fees recoverable'),
('MN', 'judgment_renewal_fee', true, 'MS 548.18', 'Judgment renewal fees recoverable'),
('MN', 'lien_recording_fee', true, 'MS 550.03', 'Lien recording fees recoverable'),
('MN', 'post_judgment_costs_taxed_by_court', true, 'MS 549.01', 'Court-approved post-judgment costs'),
('MN', 'skiptracing', false, NULL, 'Not recoverable from debtor'),
('MN', 'database_search', false, NULL, 'Not recoverable from debtor'),
('MN', 'private_investigator', false, NULL, 'Not recoverable from debtor'),
('MN', 'internal_admin', false, NULL, 'Not recoverable from debtor'),
('MN', 'travel', false, NULL, 'Not recoverable from debtor'),
('MN', 'software_subscription', false, NULL, 'Not recoverable from debtor'),
('MN', 'commission', false, NULL, 'Not recoverable from debtor'),
('MN', 'business_expense', false, NULL, 'Not recoverable from debtor');

COMMENT ON TABLE state_cost_rules IS 'Defines which cost categories are recoverable from debtors per state statute';
COMMENT ON COLUMN case_costs.billable_to_debtor IS 'Can this cost be legally added to the judgment amount per state law';
COMMENT ON COLUMN case_costs.billable_category IS 'Type of cost for recovery rules lookup';
COMMENT ON COLUMN payments.hold_status IS '90-day bankruptcy preference hold status';
COMMENT ON COLUMN payments.hold_until_date IS 'Date when payment hold expires (payment_date + 90 days)';