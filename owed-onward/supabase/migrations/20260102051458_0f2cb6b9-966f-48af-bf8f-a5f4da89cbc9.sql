-- Add batch_approved status to case_status enum for tracking cases approved in batch review
-- that haven't yet had a contract generated

ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'batch_approved';