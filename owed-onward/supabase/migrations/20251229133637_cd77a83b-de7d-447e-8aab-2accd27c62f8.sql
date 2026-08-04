-- ================================================
-- PHASE 1: Security Enhancement Database Schema
-- ================================================

-- 1. MFA Secrets Table (Two-Factor Authentication)
CREATE TABLE public.mfa_secrets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  totp_secret TEXT NOT NULL,
  backup_codes JSONB DEFAULT '[]'::jsonb,
  is_enabled BOOLEAN DEFAULT false,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS for MFA secrets
ALTER TABLE public.mfa_secrets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own MFA settings" 
ON public.mfa_secrets 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update own MFA settings" 
ON public.mfa_secrets 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all MFA settings" 
ON public.mfa_secrets 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

-- 2. Active Sessions Table
CREATE TABLE public.active_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  session_token TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  device_info JSONB DEFAULT '{}'::jsonb,
  last_activity_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_sessions_user ON public.active_sessions(user_id);
CREATE INDEX idx_sessions_activity ON public.active_sessions(last_activity_at);
CREATE INDEX idx_sessions_token ON public.active_sessions(session_token);

-- RLS for active sessions
ALTER TABLE public.active_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sessions" 
ON public.active_sessions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sessions" 
ON public.active_sessions 
FOR DELETE 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all sessions" 
ON public.active_sessions 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete any session" 
ON public.active_sessions 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- 3. Login Attempts Table
CREATE TABLE public.login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  success BOOLEAN NOT NULL,
  failure_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_login_email ON public.login_attempts(email);
CREATE INDEX idx_login_ip ON public.login_attempts(ip_address);
CREATE INDEX idx_login_time ON public.login_attempts(created_at DESC);

-- RLS for login attempts (admin only viewing)
ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view login attempts" 
ON public.login_attempts 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));

-- 4. Security Alerts Table
CREATE TABLE public.security_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  title TEXT NOT NULL,
  description TEXT,
  user_id UUID,
  ip_address TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_alerts_severity ON public.security_alerts(severity);
CREATE INDEX idx_alerts_time ON public.security_alerts(created_at DESC);
CREATE INDEX idx_alerts_type ON public.security_alerts(alert_type);

-- RLS for security alerts
ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage security alerts" 
ON public.security_alerts 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view security alerts" 
ON public.security_alerts 
FOR SELECT 
USING (has_role(auth.uid(), 'staff'::app_role));

-- 5. Function to check if account is locked (5+ failed attempts in 15 min)
CREATE OR REPLACE FUNCTION public.is_account_locked(check_email TEXT)
RETURNS TABLE(is_locked BOOLEAN, locked_until TIMESTAMPTZ, failed_attempts BIGINT)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  attempt_count BIGINT;
  lockout_threshold INT := 5;
  lockout_window INTERVAL := '15 minutes';
BEGIN
  SELECT COUNT(*) INTO attempt_count
  FROM public.login_attempts
  WHERE email = LOWER(check_email)
    AND success = false
    AND created_at > NOW() - lockout_window;

  RETURN QUERY SELECT 
    attempt_count >= lockout_threshold,
    CASE 
      WHEN attempt_count >= lockout_threshold THEN 
        (SELECT MAX(created_at) + lockout_window FROM public.login_attempts WHERE email = LOWER(check_email) AND success = false)
      ELSE NULL 
    END,
    attempt_count;
END;
$$;

-- 6. Function to log login attempt
CREATE OR REPLACE FUNCTION public.log_login_attempt(
  p_email TEXT,
  p_ip_address TEXT,
  p_user_agent TEXT,
  p_success BOOLEAN,
  p_failure_reason TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_id UUID;
BEGIN
  INSERT INTO public.login_attempts (email, ip_address, user_agent, success, failure_reason)
  VALUES (LOWER(p_email), p_ip_address, p_user_agent, p_success, p_failure_reason)
  RETURNING id INTO new_id;
  
  -- Create security alert for suspicious activity
  IF NOT p_success THEN
    DECLARE
      recent_failures BIGINT;
    BEGIN
      SELECT COUNT(*) INTO recent_failures
      FROM public.login_attempts
      WHERE email = LOWER(p_email)
        AND success = false
        AND created_at > NOW() - INTERVAL '15 minutes';
      
      -- Alert on 3+ failed attempts
      IF recent_failures >= 3 THEN
        INSERT INTO public.security_alerts (alert_type, severity, title, description, ip_address, metadata)
        VALUES (
          'multiple_failed_logins',
          CASE WHEN recent_failures >= 5 THEN 'high' ELSE 'medium' END,
          'Multiple Failed Login Attempts',
          'Email: ' || p_email || ' has ' || recent_failures || ' failed login attempts',
          p_ip_address,
          jsonb_build_object('email', p_email, 'failed_attempts', recent_failures)
        );
      END IF;
    END;
  END IF;
  
  RETURN new_id;
END;
$$;

-- 7. Function to create/update session
CREATE OR REPLACE FUNCTION public.upsert_session(
  p_user_id UUID,
  p_session_token TEXT,
  p_ip_address TEXT,
  p_user_agent TEXT,
  p_device_info JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  session_id UUID;
  session_duration INTERVAL := '24 hours';
BEGIN
  -- Check for existing session with same token
  SELECT id INTO session_id
  FROM public.active_sessions
  WHERE user_id = p_user_id AND session_token = p_session_token;
  
  IF session_id IS NOT NULL THEN
    -- Update existing session
    UPDATE public.active_sessions
    SET last_activity_at = NOW(),
        expires_at = NOW() + session_duration,
        ip_address = COALESCE(p_ip_address, ip_address),
        user_agent = COALESCE(p_user_agent, user_agent)
    WHERE id = session_id;
  ELSE
    -- Create new session
    INSERT INTO public.active_sessions (user_id, session_token, ip_address, user_agent, device_info, expires_at)
    VALUES (p_user_id, p_session_token, p_ip_address, p_user_agent, p_device_info, NOW() + session_duration)
    RETURNING id INTO session_id;
    
    -- Check for new device/IP alert
    IF NOT EXISTS (
      SELECT 1 FROM public.active_sessions
      WHERE user_id = p_user_id AND ip_address = p_ip_address AND id != session_id
    ) THEN
      INSERT INTO public.security_alerts (alert_type, severity, title, description, user_id, ip_address, metadata)
      VALUES (
        'new_device_login',
        'low',
        'Login from New Location',
        'User logged in from a new IP address',
        p_user_id,
        p_ip_address,
        jsonb_build_object('user_agent', p_user_agent, 'device_info', p_device_info)
      );
    END IF;
  END IF;
  
  RETURN session_id;
END;
$$;

-- 8. Function to check if MFA is required for user
CREATE OR REPLACE FUNCTION public.is_mfa_required(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.mfa_secrets
    WHERE user_id = p_user_id AND is_enabled = true
  );
END;
$$;

-- 9. Cleanup old sessions (can be called by cron)
CREATE OR REPLACE FUNCTION public.cleanup_expired_sessions()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM public.active_sessions
  WHERE expires_at < NOW()
  RETURNING COUNT(*) INTO deleted_count;
  
  RETURN deleted_count;
END;
$$;

-- 10. Cleanup old login attempts (keep 30 days)
CREATE OR REPLACE FUNCTION public.cleanup_old_login_attempts()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM public.login_attempts
  WHERE created_at < NOW() - INTERVAL '30 days'
  RETURNING COUNT(*) INTO deleted_count;
  
  RETURN deleted_count;
END;
$$;