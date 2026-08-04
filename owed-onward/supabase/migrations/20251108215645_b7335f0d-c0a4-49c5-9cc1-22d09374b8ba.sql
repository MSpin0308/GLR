-- Fix function to properly handle UUIDs
CREATE OR REPLACE FUNCTION consolidate_batch_contracts(p_batch_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_case_ids UUID[];
  v_primary_case_id UUID;
  v_org_id UUID;
  v_template_id UUID;
  v_user_id UUID;
BEGIN
  -- Get all case IDs in this batch  
  SELECT array_agg(id ORDER BY created_at), organization_id
  INTO v_case_ids, v_org_id
  FROM cases
  WHERE batch_id = p_batch_id
  AND status IN ('contract_pending', 'contract_signed')
  GROUP BY organization_id;
  
  IF v_case_ids IS NULL OR array_length(v_case_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'No eligible cases found in batch';
  END IF;
  
  v_primary_case_id := v_case_ids[1];
  
  -- Get assignment template
  SELECT id INTO v_template_id
  FROM document_templates
  WHERE document_type = 'assignment_of_judgment'
  AND is_active = true
  LIMIT 1;
  
  -- Get current user (or use system)
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    -- Use first staff member as fallback
    SELECT user_id INTO v_user_id
    FROM user_roles
    WHERE role = 'admin'
    LIMIT 1;
  END IF;
  
  -- Delete individual contracts for these cases
  DELETE FROM documents
  WHERE case_id = ANY(v_case_ids)
  AND document_type = 'assignment_of_judgment';
  
  -- Create ONE master contract with related_case_ids
  INSERT INTO documents (
    case_id,
    organization_id,
    document_type,
    file_name,
    file_path,
    uploaded_by,
    template_id,
    generation_method,
    related_case_ids,
    requires_signature,
    requires_notary
  ) VALUES (
    v_primary_case_id,
    v_org_id,
    'assignment_of_judgment',
    'Master_Contract_Batch_' || p_batch_id || '.docx',
    'contracts/master_' || p_batch_id || '.docx',
    v_user_id,
    v_template_id,
    'batch',
    v_case_ids,
    true,
    true
  );
END;
$$;