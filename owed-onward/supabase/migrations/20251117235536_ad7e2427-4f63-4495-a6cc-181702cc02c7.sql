-- Create table for storing API secrets
CREATE TABLE IF NOT EXISTS public.api_secrets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  secret_key TEXT UNIQUE NOT NULL,
  secret_value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.api_secrets ENABLE ROW LEVEL SECURITY;

-- Only admins can view secrets
CREATE POLICY "Only admins can view api_secrets"
  ON public.api_secrets
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- Only admins can insert/update secrets
CREATE POLICY "Only admins can modify api_secrets"
  ON public.api_secrets
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );