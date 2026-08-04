-- Add new document types for Master Agreements and Schedule A
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'assignment_contract';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'purchase_contract';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'schedule_a';