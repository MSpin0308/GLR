-- Deactivate single-case amendment templates (not needed - multi-judgment amendments work for both)
UPDATE document_templates
SET is_active = false,
    description = description || ' [DEPRECATED: Use multi-judgment amendment templates for all cases]'
WHERE name IN (
  'Amendment to Purchase Agreement (Single - Contingency)',
  'Amendment to Purchase Agreement (Single - Outright)'
);