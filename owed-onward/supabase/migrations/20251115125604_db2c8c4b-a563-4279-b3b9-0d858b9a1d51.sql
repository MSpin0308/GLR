
-- Add state column to document_templates and update existing Michigan templates
ALTER TABLE document_templates 
ADD COLUMN state TEXT;

-- Update existing Michigan templates
UPDATE document_templates
SET state = 'MI'
WHERE michigan_specific = true;

-- Create index for faster state lookups
CREATE INDEX idx_document_templates_state ON document_templates(state);

-- Add comment explaining multi-state support
COMMENT ON COLUMN document_templates.state IS 'Two-letter state code (MI, MN, WI, IL, IN). NULL for generic templates that work across all states.';
