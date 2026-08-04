-- Add contract type and commission override fields to organizations table
ALTER TABLE public.organizations 
ADD COLUMN IF NOT EXISTS contract_type text DEFAULT 'standard' CHECK (contract_type IN ('standard', 'master_agreement')),
ADD COLUMN IF NOT EXISTS master_agreement_document_id uuid REFERENCES public.documents(id),
ADD COLUMN IF NOT EXISTS commission_override numeric(5,2),
ADD COLUMN IF NOT EXISTS commission_notes text;

-- Add schedule_a_addendum to document_type enum
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'schedule_a_addendum';

-- Add comment for clarity
COMMENT ON COLUMN public.organizations.contract_type IS 'Type of contract: standard (per-case) or master_agreement (high-volume clients)';
COMMENT ON COLUMN public.organizations.commission_override IS 'Manual commission rate override for master agreement clients (percentage)';
COMMENT ON COLUMN public.organizations.commission_notes IS 'Notes about commission override or special pricing arrangements';