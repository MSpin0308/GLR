-- Fix remaining linter warnings

-- 1. Fix organizations_masked view to use security_invoker instead of security_definer
ALTER VIEW public.organizations_masked SET (security_invoker = true);

-- 2. Fix search_path for remaining SECURITY DEFINER functions

-- Fix audit_row_change
CREATE OR REPLACE FUNCTION public.audit_row_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  old_values_json JSONB;
  new_values_json JSONB;
  changed_fields JSONB;
BEGIN
  -- Determine action type
  IF (TG_OP = 'INSERT') THEN
    new_values_json := to_jsonb(NEW);
    old_values_json := NULL;
    
    INSERT INTO public.audit_log (
      user_id,
      action,
      entity_type,
      entity_id,
      old_values,
      new_values,
      created_at
    ) VALUES (
      auth.uid(),
      'INSERT',
      TG_TABLE_NAME,
      (to_jsonb(NEW)->>'id')::UUID,
      NULL,
      new_values_json,
      NOW()
    );
    
    RETURN NEW;
    
  ELSIF (TG_OP = 'UPDATE') THEN
    -- Only log changed fields
    changed_fields := '{}'::JSONB;
    
    -- Compare old and new, only include changed columns
    SELECT jsonb_object_agg(key, value)
    INTO changed_fields
    FROM jsonb_each(to_jsonb(NEW))
    WHERE to_jsonb(NEW)->key IS DISTINCT FROM to_jsonb(OLD)->key;
    
    IF changed_fields IS NOT NULL AND changed_fields != '{}'::JSONB THEN
      -- Get corresponding old values for changed fields
      SELECT jsonb_object_agg(key, to_jsonb(OLD)->key)
      INTO old_values_json
      FROM jsonb_object_keys(changed_fields) AS key;
      
      INSERT INTO public.audit_log (
        user_id,
        action,
        entity_type,
        entity_id,
        old_values,
        new_values,
        created_at
      ) VALUES (
        auth.uid(),
        'UPDATE',
        TG_TABLE_NAME,
        (to_jsonb(NEW)->>'id')::UUID,
        old_values_json,
        changed_fields,
        NOW()
      );
    END IF;
    
    RETURN NEW;
    
  ELSIF (TG_OP = 'DELETE') THEN
    old_values_json := to_jsonb(OLD);
    
    INSERT INTO public.audit_log (
      user_id,
      action,
      entity_type,
      entity_id,
      old_values,
      new_values,
      created_at
    ) VALUES (
      auth.uid(),
      'DELETE',
      TG_TABLE_NAME,
      (to_jsonb(OLD)->>'id')::UUID,
      old_values_json,
      NULL,
      NOW()
    );
    
    RETURN OLD;
  END IF;
  
  RETURN NULL;
END;
$$;