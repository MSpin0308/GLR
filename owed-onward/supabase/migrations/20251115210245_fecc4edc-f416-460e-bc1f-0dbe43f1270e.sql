-- Create missing single-case amendment templates
-- These templates will need actual DOCX files uploaded via the template uploader

INSERT INTO document_templates (
  name,
  category,
  document_type,
  template_file_path,
  merge_fields,
  requires_notary,
  requires_court_filing,
  is_active,
  description
) VALUES 
(
  'Amendment to Purchase Agreement (Single - Contingency)',
  'contract',
  'assignment_of_judgment',
  'templates/amendments/single_contingency_amendment.docx',
  '["case_number", "debtor_name", "original_judgment_amount", "judgment_date", "original_contract_date", "creditor_name", "organization_name"]'::jsonb,
  true,
  false,
  true,
  'Amendment to add additional single judgment to existing contingency agreement'
),
(
  'Amendment to Purchase Agreement (Single - Outright)',
  'contract',
  'assignment_of_judgment',
  'templates/amendments/single_outright_amendment.docx',
  '["case_number", "debtor_name", "original_judgment_amount", "judgment_date", "purchase_amount", "original_contract_date", "creditor_name", "organization_name"]'::jsonb,
  true,
  false,
  true,
  'Amendment to add additional single judgment to existing outright purchase agreement'
);

-- Add comment to guide template upload
COMMENT ON COLUMN document_templates.template_file_path IS 'Path to template file in storage. Use /admin/template-uploader to upload DOCX files.';