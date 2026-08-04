-- Add pre-assignment screening fields to cases table
ALTER TABLE cases ADD COLUMN IF NOT EXISTS has_original_judgment_copy boolean DEFAULT NULL;
ALTER TABLE cases ADD COLUMN IF NOT EXISTS previously_assigned boolean DEFAULT NULL;
ALTER TABLE cases ADD COLUMN IF NOT EXISTS is_default_judgment boolean DEFAULT NULL;
ALTER TABLE cases ADD COLUMN IF NOT EXISTS has_received_payments boolean DEFAULT NULL;
ALTER TABLE cases ADD COLUMN IF NOT EXISTS payments_received_amount numeric DEFAULT NULL;
ALTER TABLE cases ADD COLUMN IF NOT EXISTS has_bankruptcy_filing boolean DEFAULT NULL;
ALTER TABLE cases ADD COLUMN IF NOT EXISTS debtor_moved_out_of_country boolean DEFAULT NULL;
ALTER TABLE cases ADD COLUMN IF NOT EXISTS debtor_age_or_status text DEFAULT NULL;
ALTER TABLE cases ADD COLUMN IF NOT EXISTS attorney_represented boolean DEFAULT NULL;
ALTER TABLE cases ADD COLUMN IF NOT EXISTS judgment_against_business boolean DEFAULT NULL;
ALTER TABLE cases ADD COLUMN IF NOT EXISTS screening_notes text DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN cases.has_original_judgment_copy IS 'Pre-screening: Does creditor have original judgment copy (not a deal breaker if no)';
COMMENT ON COLUMN cases.previously_assigned IS 'Pre-screening: Has judgment been assigned before (RED FLAG if yes)';
COMMENT ON COLUMN cases.is_default_judgment IS 'Pre-screening: Is this a default judgment';
COMMENT ON COLUMN cases.has_received_payments IS 'Pre-screening: Have any payments been received';
COMMENT ON COLUMN cases.payments_received_amount IS 'Pre-screening: Amount of payments received if any';
COMMENT ON COLUMN cases.has_bankruptcy_filing IS 'Pre-screening: Any bankruptcy filing notice (RED FLAG if yes)';
COMMENT ON COLUMN cases.debtor_moved_out_of_country IS 'Pre-screening: Has debtor moved out of country (RED FLAG if yes)';
COMMENT ON COLUMN cases.debtor_age_or_status IS 'Pre-screening: Debtor age or deceased status (over 70 or deceased problematic unless non-exempt assets)';
COMMENT ON COLUMN cases.attorney_represented IS 'Pre-screening: Was creditor represented by attorney';
COMMENT ON COLUMN cases.judgment_against_business IS 'Pre-screening: Was judgment against a business';
COMMENT ON COLUMN cases.screening_notes IS 'Pre-screening: Additional notes about screening questions';