-- Update leads table: add "archived" to status constraint and add tracking columns
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_status_check;
ALTER TABLE leads ADD CONSTRAINT leads_status_check 
  CHECK (status = ANY (ARRAY['new', 'contacted', 'qualified', 'converted', 'rejected', 'collected', 'archived']));

ALTER TABLE leads ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS archived_reason TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS archived_from_status TEXT;

-- Update bulk_case_submissions table: add "archived" to status constraint and add tracking columns
ALTER TABLE bulk_case_submissions DROP CONSTRAINT IF EXISTS bulk_case_submissions_status_check;
ALTER TABLE bulk_case_submissions ADD CONSTRAINT bulk_case_submissions_status_check 
  CHECK (status = ANY (ARRAY['new', 'contacted', 'qualified', 'converted', 'rejected', 'archived']));

ALTER TABLE bulk_case_submissions ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE bulk_case_submissions ADD COLUMN IF NOT EXISTS archived_reason TEXT;
ALTER TABLE bulk_case_submissions ADD COLUMN IF NOT EXISTS archived_from_status TEXT;

-- Update lead_invitations table: add "archived" to status constraint and add tracking columns
ALTER TABLE lead_invitations DROP CONSTRAINT IF EXISTS lead_invitations_status_check;
ALTER TABLE lead_invitations ADD CONSTRAINT lead_invitations_status_check 
  CHECK (status = ANY (ARRAY['pending', 'accepted', 'expired', 'cancelled', 'archived']));

ALTER TABLE lead_invitations ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE lead_invitations ADD COLUMN IF NOT EXISTS archived_reason TEXT;