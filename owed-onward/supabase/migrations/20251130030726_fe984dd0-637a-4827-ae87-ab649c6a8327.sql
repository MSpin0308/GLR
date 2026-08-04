-- Add new case statuses to the enum
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'acknowledgment_pending';
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'awaiting_notarization';
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'notarization_uploaded';
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'awaiting_mailed_notarization';

-- Add notarization_method column to documents table
ALTER TABLE documents ADD COLUMN IF NOT EXISTS notarization_method text;

-- Add comment for documentation
COMMENT ON COLUMN documents.notarization_method IS 'How the client will notarize: upload, mail, or remote (future)';