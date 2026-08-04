-- Helper functions for system_settings access

CREATE OR REPLACE FUNCTION get_system_setting(key TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT setting_value INTO result
  FROM system_settings
  WHERE setting_key = key;
  
  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION update_system_setting(key TEXT, value JSONB, user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE system_settings
  SET setting_value = value,
      updated_at = NOW(),
      updated_by = user_id
  WHERE setting_key = key;
END;
$$;