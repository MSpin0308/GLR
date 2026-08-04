-- ================================================
-- PHASE 2: Security Enhancements
-- ================================================

-- 1. IP Allowlist Table
CREATE TABLE public.ip_allowlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address INET NOT NULL,
  description TEXT,
  created_by UUID,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(ip_address)
);

CREATE INDEX idx_ip_allowlist_active ON public.ip_allowlist(is_active) WHERE is_active = true;

-- RLS for IP allowlist
ALTER TABLE public.ip_allowlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage IP allowlist" 
ON public.ip_allowlist 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view IP allowlist" 
ON public.ip_allowlist 
FOR SELECT 
USING (has_role(auth.uid(), 'staff'::app_role));

-- 2. Function to check if IP is allowed (returns true if allowlist is empty or IP is in list)
CREATE OR REPLACE FUNCTION public.check_ip_allowed(check_ip TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  has_entries BOOLEAN;
  ip_found BOOLEAN;
BEGIN
  -- Check if allowlist has any active entries
  SELECT EXISTS (SELECT 1 FROM public.ip_allowlist WHERE is_active = true) INTO has_entries;
  
  -- If no entries, allow all (allowlist not enforced)
  IF NOT has_entries THEN
    RETURN true;
  END IF;
  
  -- Check if IP is in the allowlist
  SELECT EXISTS (
    SELECT 1 FROM public.ip_allowlist 
    WHERE ip_address = check_ip::inet AND is_active = true
  ) INTO ip_found;
  
  RETURN ip_found;
END;
$$;

-- 3. Security settings table for configuration
CREATE TABLE public.security_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value JSONB NOT NULL DEFAULT '{}',
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT now(),
  updated_by UUID
);

-- RLS for security settings
ALTER TABLE public.security_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage security settings" 
ON public.security_settings 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view security settings" 
ON public.security_settings 
FOR SELECT 
USING (has_role(auth.uid(), 'staff'::app_role));

-- Insert default security settings
INSERT INTO public.security_settings (setting_key, setting_value, description)
VALUES 
  ('ip_allowlist_enabled', '{"enabled": false}'::jsonb, 'Enable IP allowlist for admin access'),
  ('mfa_required_roles', '{"roles": ["admin"]}'::jsonb, 'Roles that require MFA'),
  ('session_timeout_minutes', '{"admin": 30, "staff": 30, "creditor": 60, "debtor": 60}'::jsonb, 'Session timeout by role'),
  ('password_policy', '{"min_length": 8, "require_uppercase": true, "require_number": true, "require_special": false, "check_breached": true}'::jsonb, 'Password requirements'),
  ('lockout_policy', '{"max_attempts": 5, "lockout_minutes": 15}'::jsonb, 'Account lockout settings');

-- 4. Leaked passwords cache table (for caching HIBP results)
CREATE TABLE public.password_breach_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hash_prefix TEXT NOT NULL,
  breach_count INTEGER NOT NULL DEFAULT 0,
  checked_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(hash_prefix)
);

CREATE INDEX idx_breach_cache_prefix ON public.password_breach_cache(hash_prefix);
CREATE INDEX idx_breach_cache_time ON public.password_breach_cache(checked_at);

-- No RLS needed - accessed only by edge functions with service role