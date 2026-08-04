
-- Add new document_type enum values for specific contract types
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'single_contingency_contract';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'single_outright_contract';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'multi_contingency_contract';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'multi_outright_contract';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'contingency_amendment';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'outright_amendment';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'master_contingency_contract';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'master_outright_contract';
