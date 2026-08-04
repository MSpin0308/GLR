-- PHASE 4.1: Add missing columns to enforcement_actions table
ALTER TABLE public.enforcement_actions
ADD COLUMN IF NOT EXISTS court_filing_date date,
ADD COLUMN IF NOT EXISTS court_filing_number text,
ADD COLUMN IF NOT EXISTS next_action_date date,
ADD COLUMN IF NOT EXISTS renewal_due_date date;

-- Add index for renewal reminders
CREATE INDEX IF NOT EXISTS idx_enforcement_renewal_due 
ON public.enforcement_actions(renewal_due_date) 
WHERE renewal_due_date IS NOT NULL AND status NOT IN ('satisfied', 'released', 'failed');

-- PHASE 3.1: Insert Michigan court form templates
INSERT INTO public.document_templates (name, category, document_type, template_file_path, description, merge_fields, requires_notary, michigan_specific, is_active)
VALUES
-- Wage Garnishment Package
(
  'Request and Writ of Garnishment (MC-12)',
  'court_form',
  'wage_garnishment',
  'templates/court_forms/MC-12_Wage_Garnishment.docx',
  'Michigan Court Form MC-12 for wage garnishment',
  '["case_number", "court_name", "debtor_name", "employer_name", "employer_address", "judgment_amount", "interest_accrued", "total_owed", "creditor_name", "creditor_address", "garnishment_percentage", "court_county"]'::jsonb,
  false,
  true,
  true
),
(
  'Disclosure Form (MC-14)',
  'court_form',
  'wage_garnishment',
  'templates/court_forms/MC-14_Disclosure.docx',
  'Michigan Court Form MC-14 employer disclosure form',
  '["employer_name", "debtor_name", "garnishment_start_date", "garnishment_percentage", "pay_frequency", "periodic_amount"]'::jsonb,
  false,
  true,
  true
),
(
  'Periodic Notice to Debtor',
  'court_form',
  'wage_garnishment',
  'templates/court_forms/Periodic_Notice_Debtor.docx',
  'Notice sent to debtor for each garnishment payment',
  '["debtor_name", "debtor_address", "employer_name", "periodic_amount", "balance_remaining", "case_number", "garnishment_date"]'::jsonb,
  false,
  true,
  true
),
-- Bank Levy Package
(
  'Writ of Execution (Bank Levy)',
  'court_form',
  'bank_levy',
  'templates/court_forms/Writ_Execution_Bank_Levy.docx',
  'Writ of Execution for bank levy',
  '["case_number", "court_name", "debtor_name", "bank_name", "bank_address", "levy_amount", "account_last4", "court_county", "creditor_name"]'::jsonb,
  false,
  true,
  true
),
(
  'Notice to Financial Institution',
  'court_form',
  'bank_levy',
  'templates/court_forms/Notice_Financial_Institution.docx',
  'Notice to bank regarding levy and hold',
  '["bank_name", "debtor_name", "levy_amount", "response_due_date", "account_last4", "case_number"]'::jsonb,
  false,
  true,
  true
),
-- Property Lien Package
(
  'Abstract of Judgment',
  'court_form',
  'property_lien',
  'templates/court_forms/Abstract_of_Judgment.docx',
  'Abstract of Judgment for property lien filing',
  '["case_number", "court_name", "debtor_name", "judgment_date", "judgment_amount", "interest_rate", "property_county", "creditor_name", "creditor_address"]'::jsonb,
  false,
  true,
  true
),
(
  'Notice of Lien',
  'court_form',
  'property_lien',
  'templates/court_forms/Notice_of_Lien.docx',
  'Notice of lien on real property',
  '["debtor_name", "property_address", "lien_amount", "recording_date", "case_number", "property_county"]'::jsonb,
  false,
  true,
  true
)
ON CONFLICT DO NOTHING;

-- PHASE 4.3: Create function for enforcement status transitions
CREATE OR REPLACE FUNCTION public.handle_enforcement_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Transition to 'filed' when court_filing_date is set
  IF NEW.court_filing_date IS NOT NULL AND OLD.court_filing_date IS NULL AND NEW.status = 'pending' THEN
    NEW.status := 'filed';
    
    -- Create activity log
    INSERT INTO public.case_activities (
      case_id,
      activity_type,
      description,
      outcome,
      related_enforcement_id,
      performed_at
    ) VALUES (
      NEW.case_id,
      'EnforcementFiled',
      'Enforcement action filed with court',
      CONCAT(NEW.action_type, ' filed on ', NEW.court_filing_date),
      NEW.id,
      NOW()
    );
  END IF;
  
  -- Transition to 'served' when served_at is set
  IF NEW.served_at IS NOT NULL AND OLD.served_at IS NULL AND NEW.status = 'filed' THEN
    NEW.status := 'served';
    
    -- Create activity log
    INSERT INTO public.case_activities (
      case_id,
      activity_type,
      description,
      outcome,
      related_enforcement_id,
      performed_at
    ) VALUES (
      NEW.case_id,
      'EnforcementServed',
      'Enforcement action served',
      CONCAT(NEW.action_type, ' served on ', NEW.served_at),
      NEW.id,
      NOW()
    );
  END IF;
  
  -- Set renewal due date for wage garnishments (180 days in Michigan)
  IF NEW.action_type = 'wage_garnishment' AND NEW.served_at IS NOT NULL AND NEW.renewal_due_date IS NULL THEN
    NEW.renewal_due_date := NEW.served_at::date + INTERVAL '180 days';
  END IF;
  
  -- Set renewal due date for property liens (10 years in Michigan)
  IF NEW.action_type = 'property_lien' AND NEW.filed_at IS NOT NULL AND NEW.renewal_due_date IS NULL THEN
    NEW.renewal_due_date := NEW.filed_at::date + INTERVAL '10 years';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger
DROP TRIGGER IF EXISTS enforcement_status_change_trigger ON public.enforcement_actions;
CREATE TRIGGER enforcement_status_change_trigger
  BEFORE UPDATE ON public.enforcement_actions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_enforcement_status_change();

-- Add comment
COMMENT ON FUNCTION public.handle_enforcement_status_change() IS 'Automatically transitions enforcement action status and sets renewal dates based on Michigan law';
