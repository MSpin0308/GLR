-- Add batch-level review tracking columns
ALTER TABLE public.case_batches
ADD COLUMN IF NOT EXISTS cases_approved integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS cases_rejected integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS contract_generated_at timestamptz,
ADD COLUMN IF NOT EXISTS contract_document_id uuid REFERENCES public.documents(id);

-- Add index for efficient lookup
CREATE INDEX IF NOT EXISTS idx_case_batches_contract_document ON public.case_batches(contract_document_id);

-- Add related_case_ids to documents table for batch contracts
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS related_case_ids uuid[] DEFAULT '{}';

-- Add index for finding documents by related cases
CREATE INDEX IF NOT EXISTS idx_documents_related_case_ids ON public.documents USING GIN(related_case_ids);