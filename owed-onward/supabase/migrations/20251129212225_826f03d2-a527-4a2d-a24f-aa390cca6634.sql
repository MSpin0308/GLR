-- Add more document type enum values for enforcement
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'writ_garnishment';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'employer_disclosure';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'bank_levy_notice';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'notification_letter';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'initial_demand_letter';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'reminder_letter';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'final_notice_letter';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'enforcement_notice_letter';

-- Create letter templates for the sequences
INSERT INTO document_templates (name, category, document_type, template_file_path, description, is_active, requires_notary, state, merge_fields)
VALUES 
  ('Initial Demand Letter', 'letter', 'initial_demand_letter', 'letters/initial_demand.docx', 'First contact letter when case becomes active', true, false, NULL, '["debtor_name", "debtor_address", "creditor_name", "judgment_amount", "case_number", "judgment_date"]'::jsonb),
  ('30-Day Reminder Letter', 'letter', 'reminder_letter', 'letters/30_day_reminder.docx', 'Follow-up letter 30 days after no payment', true, false, NULL, '["debtor_name", "debtor_address", "creditor_name", "judgment_amount", "case_number", "balance_due"]'::jsonb),
  ('Payment Arrangement Follow-up', 'letter', 'reminder_letter', 'letters/payment_followup.docx', 'Letter when payment arrangement is missed', true, false, NULL, '["debtor_name", "debtor_address", "creditor_name", "judgment_amount", "case_number", "missed_amount"]'::jsonb),
  ('60-Day Second Reminder', 'letter', 'reminder_letter', 'letters/60_day_reminder.docx', 'Stronger follow-up at 60 days overdue', true, false, NULL, '["debtor_name", "debtor_address", "creditor_name", "judgment_amount", "case_number", "balance_due"]'::jsonb),
  ('90-Day Final Notice', 'letter', 'final_notice_letter', 'letters/final_notice.docx', 'Final warning before enforcement action', true, false, NULL, '["debtor_name", "debtor_address", "creditor_name", "judgment_amount", "case_number", "enforcement_deadline"]'::jsonb),
  ('Enforcement Notice Letter', 'letter', 'enforcement_notice_letter', 'letters/enforcement_notice.docx', 'Notice that enforcement action has begun', true, false, NULL, '["debtor_name", "debtor_address", "creditor_name", "judgment_amount", "case_number", "enforcement_type"]'::jsonb)
ON CONFLICT DO NOTHING;

-- Link letter sequences to the new templates
UPDATE letter_sequences SET template_id = (SELECT id FROM document_templates WHERE name = 'Initial Demand Letter' LIMIT 1) WHERE name = 'Initial Demand - Case Active';
UPDATE letter_sequences SET template_id = (SELECT id FROM document_templates WHERE name = '30-Day Reminder Letter' LIMIT 1) WHERE name = 'First Reminder - 30 Days';
UPDATE letter_sequences SET template_id = (SELECT id FROM document_templates WHERE name = 'Payment Arrangement Follow-up' LIMIT 1) WHERE name = 'Payment Arrangement Follow-up';
UPDATE letter_sequences SET template_id = (SELECT id FROM document_templates WHERE name = '60-Day Second Reminder' LIMIT 1) WHERE name = 'Second Reminder - 60 Days';
UPDATE letter_sequences SET template_id = (SELECT id FROM document_templates WHERE name = '90-Day Final Notice' LIMIT 1) WHERE name = 'Final Notice - 90 Days';
UPDATE letter_sequences SET template_id = (SELECT id FROM document_templates WHERE name = 'Enforcement Notice Letter' LIMIT 1) WHERE name = 'Enforcement Notice';

-- Add enforcement document templates (writs, etc.) for states
INSERT INTO document_templates (name, category, document_type, template_file_path, description, is_active, requires_notary, state, requires_court_filing, merge_fields)
VALUES 
  ('MI Writ of Garnishment', 'enforcement', 'writ_garnishment', 'enforcement/mi_writ_garnishment.docx', 'Michigan writ of garnishment for wage garnishment', true, false, 'MI', true, '["debtor_name", "creditor_name", "employer_name", "employer_address", "judgment_amount", "case_number"]'::jsonb),
  ('MI Employer Disclosure Request', 'enforcement', 'employer_disclosure', 'enforcement/mi_employer_disclosure.docx', 'Michigan employer disclosure request', true, false, 'MI', false, '["employer_name", "employer_address", "debtor_name", "case_number"]'::jsonb),
  ('MI Bank Levy Instructions', 'enforcement', 'bank_levy_notice', 'enforcement/mi_bank_levy.docx', 'Michigan bank levy instructions', true, false, 'MI', true, '["bank_name", "bank_address", "debtor_name", "judgment_amount", "case_number"]'::jsonb),
  ('MI Debtor Notice of Garnishment', 'enforcement', 'notification_letter', 'enforcement/mi_debtor_garnishment_notice.docx', 'Notice to debtor about wage garnishment', true, false, 'MI', false, '["debtor_name", "debtor_address", "employer_name", "judgment_amount", "case_number"]'::jsonb),
  ('IN Writ of Garnishment', 'enforcement', 'writ_garnishment', 'enforcement/in_writ_garnishment.docx', 'Indiana writ of garnishment', true, false, 'IN', true, '["debtor_name", "creditor_name", "employer_name", "employer_address", "judgment_amount", "case_number"]'::jsonb),
  ('IL Wage Deduction Summons', 'enforcement', 'writ_garnishment', 'enforcement/il_wage_deduction.docx', 'Illinois wage deduction summons', true, false, 'IL', true, '["debtor_name", "creditor_name", "employer_name", "employer_address", "judgment_amount", "case_number"]'::jsonb),
  ('WI Earnings Garnishment', 'enforcement', 'writ_garnishment', 'enforcement/wi_earnings_garnishment.docx', 'Wisconsin earnings garnishment', true, false, 'WI', true, '["debtor_name", "creditor_name", "employer_name", "employer_address", "judgment_amount", "case_number"]'::jsonb),
  ('MN Garnishment Summons', 'enforcement', 'writ_garnishment', 'enforcement/mn_garnishment_summons.docx', 'Minnesota garnishment summons', true, false, 'MN', true, '["debtor_name", "creditor_name", "employer_name", "employer_address", "judgment_amount", "case_number"]'::jsonb)
ON CONFLICT DO NOTHING;