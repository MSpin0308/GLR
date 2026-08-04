-- Phase 2: Add hybrid template system columns to document_templates
ALTER TABLE document_templates
ADD COLUMN IF NOT EXISTS storage_type TEXT DEFAULT 'file' CHECK (storage_type IN ('file', 'database')),
ADD COLUMN IF NOT EXISTS requires_court_filing BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS template_content TEXT,
ADD COLUMN IF NOT EXISTS formatting_type TEXT DEFAULT 'docx' CHECK (formatting_type IN ('docx', 'html', 'pdf')),
ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS last_edited_by UUID REFERENCES profiles(id),
ADD COLUMN IF NOT EXISTS last_edited_at TIMESTAMPTZ;

-- Mark existing court forms as requiring court filing
UPDATE document_templates 
SET requires_court_filing = true 
WHERE document_type IN ('wage_garnishment', 'bank_levy', 'property_lien', 'writ_of_garnishment', 'writ_of_execution', 'abstract_of_judgment')
AND category = 'court_form';

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_document_templates_state_type ON document_templates(state, document_type) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_document_templates_court_filing ON document_templates(requires_court_filing) WHERE is_active = true;

COMMENT ON COLUMN document_templates.storage_type IS 'file = stored in Supabase Storage as .docx, database = stored as HTML in template_content column';
COMMENT ON COLUMN document_templates.requires_court_filing IS 'true = must use official state-specific court form, false = universal template with state logic';
COMMENT ON COLUMN document_templates.template_content IS 'HTML content for database-stored universal templates';
COMMENT ON COLUMN document_templates.version IS 'Template version number for tracking changes';