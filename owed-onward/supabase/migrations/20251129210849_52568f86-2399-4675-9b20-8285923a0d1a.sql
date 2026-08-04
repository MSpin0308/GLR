-- Add missing document type enum values for enforcement workflows
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'motion_turnover_order';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'satisfaction_of_judgment';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'lien_certificate';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'writ_of_execution';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'writ_of_garnishment';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'sheriff_instructions';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'proof_of_service';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'demand_letter';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'client_upload';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'judgment_copy';