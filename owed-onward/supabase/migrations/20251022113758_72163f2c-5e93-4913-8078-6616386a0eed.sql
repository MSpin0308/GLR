-- Fix remaining functions with missing search_path

-- Fix encrypt_field
CREATE OR REPLACE FUNCTION public.encrypt_field(plaintext text)
RETURNS bytea
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  encryption_key TEXT;
BEGIN
  -- Get encryption key from environment (to be set in Lovable Secrets)
  encryption_key := current_setting('app.encryption_key', true);
  
  IF encryption_key IS NULL THEN
    RAISE EXCEPTION 'Encryption key not configured';
  END IF;
  
  RETURN pgp_sym_encrypt(plaintext, encryption_key);
END;
$$;

-- Fix decrypt_field
CREATE OR REPLACE FUNCTION public.decrypt_field(encrypted_data bytea, entity_type text, entity_id uuid, field_name text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  encryption_key TEXT;
  decrypted_value TEXT;
BEGIN
  -- Get encryption key
  encryption_key := current_setting('app.encryption_key', true);
  
  IF encryption_key IS NULL THEN
    RAISE EXCEPTION 'Encryption key not configured';
  END IF;
  
  -- Decrypt
  decrypted_value := pgp_sym_decrypt(encrypted_data, encryption_key);
  
  -- Log decryption to audit_log
  INSERT INTO public.audit_log (user_id, action, entity_type, entity_id, new_values)
  VALUES (
    auth.uid(),
    'decrypt_field',
    entity_type,
    entity_id,
    jsonb_build_object('field_name', field_name, 'accessed_at', NOW())
  );
  
  RETURN decrypted_value;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Decryption failed: %', SQLERRM;
END;
$$;