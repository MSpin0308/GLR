-- Auto-trigger satisfaction document generation when balance reaches $0

CREATE OR REPLACE FUNCTION auto_trigger_satisfaction_document()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_case_id UUID;
  v_org_id UUID;
  v_template_id UUID;
  v_existing_doc UUID;
BEGIN
  -- Only proceed if balance_total is now 0 and wasn't before
  IF NEW.balance_total = 0 AND (OLD.balance_total IS NULL OR OLD.balance_total != 0) THEN
    v_case_id := NEW.case_id;
    
    -- Check if satisfaction document already exists
    SELECT id INTO v_existing_doc
    FROM documents
    WHERE case_id = v_case_id
    AND document_type = 'satisfaction_of_judgment'
    LIMIT 1;
    
    -- Only create if doesn't exist
    IF v_existing_doc IS NULL THEN
      -- Get organization_id from case
      SELECT organization_id INTO v_org_id
      FROM cases
      WHERE id = v_case_id;
      
      -- Get satisfaction template
      SELECT id INTO v_template_id
      FROM document_templates
      WHERE document_type = 'satisfaction_of_judgment'
      AND is_active = true
      LIMIT 1;
      
      -- Create satisfaction document record
      INSERT INTO documents (
        case_id,
        organization_id,
        document_type,
        file_name,
        file_path,
        template_id,
        generation_method,
        requires_notary,
        requires_signature
      ) VALUES (
        v_case_id,
        v_org_id,
        'satisfaction_of_judgment',
        'Satisfaction_' || v_case_id || '_' || EXTRACT(EPOCH FROM NOW())::TEXT || '.docx',
        'satisfaction/auto_' || v_case_id || '_' || EXTRACT(EPOCH FROM NOW())::TEXT || '.docx',
        v_template_id,
        'auto_trigger',
        true,
        true
      );
      
      -- Create activity log
      INSERT INTO case_activities (
        case_id,
        activity_type,
        description,
        performed_at
      ) VALUES (
        v_case_id,
        'DocumentGenerated',
        'Satisfaction of Judgment document automatically generated upon full payment',
        NOW()
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger on balance_ledger
DROP TRIGGER IF EXISTS trigger_satisfaction_on_zero_balance ON balance_ledger;
CREATE TRIGGER trigger_satisfaction_on_zero_balance
  AFTER INSERT OR UPDATE OF balance_total ON balance_ledger
  FOR EACH ROW
  EXECUTE FUNCTION auto_trigger_satisfaction_document();