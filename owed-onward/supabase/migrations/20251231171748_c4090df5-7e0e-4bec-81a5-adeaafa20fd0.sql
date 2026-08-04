-- Phase 4: Add columns to split client-facing rejection message from internal staff notes
ALTER TABLE public.cases 
  ADD COLUMN IF NOT EXISTS rejection_client_message text,
  ADD COLUMN IF NOT EXISTS rejection_internal_notes text,
  ADD COLUMN IF NOT EXISTS final_rejection_internal_notes text;

-- Add comment for documentation
COMMENT ON COLUMN public.cases.rejection_client_message IS 'Client-facing rejection message shown in creditor portal';
COMMENT ON COLUMN public.cases.rejection_internal_notes IS 'Internal staff notes about rejection (not visible to client)';
COMMENT ON COLUMN public.cases.final_rejection_internal_notes IS 'Internal staff notes about final rejection (not visible to client)';