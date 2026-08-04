-- Add contract relationship tracking fields to documents table
ALTER TABLE documents 
ADD COLUMN parent_contract_id UUID REFERENCES documents(id),
ADD COLUMN related_case_ids JSONB DEFAULT '[]'::jsonb;

-- Add index for faster lookups
CREATE INDEX idx_documents_parent_contract ON documents(parent_contract_id);

-- Add comment for clarity
COMMENT ON COLUMN documents.parent_contract_id IS 'Links amendment documents to their original parent contract';
COMMENT ON COLUMN documents.related_case_ids IS 'Array of case IDs covered by this contract or amendment';