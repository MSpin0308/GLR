-- Add 'archived' to account_status enum
ALTER TYPE account_status ADD VALUE IF NOT EXISTS 'archived';

-- Add archival tracking columns to organizations
ALTER TABLE public.organizations
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS archived_reason TEXT,
ADD COLUMN IF NOT EXISTS archived_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMPTZ DEFAULT NOW();

-- Create organization status history table for audit trail
CREATE TABLE IF NOT EXISTS public.organization_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on status history
ALTER TABLE public.organization_status_history ENABLE ROW LEVEL SECURITY;

-- RLS policies for organization_status_history (admin only)
CREATE POLICY "Admins can view organization status history"
ON public.organization_status_history
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Admins can insert organization status history"
ON public.organization_status_history
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_organizations_account_status ON public.organizations(account_status);
CREATE INDEX IF NOT EXISTS idx_organizations_archived_at ON public.organizations(archived_at);
CREATE INDEX IF NOT EXISTS idx_org_status_history_org_id ON public.organization_status_history(organization_id);

-- Function to log status changes
CREATE OR REPLACE FUNCTION public.log_organization_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.account_status IS DISTINCT FROM NEW.account_status THEN
    INSERT INTO public.organization_status_history (
      organization_id,
      from_status,
      to_status,
      changed_by,
      reason
    ) VALUES (
      NEW.id,
      OLD.account_status::TEXT,
      NEW.account_status::TEXT,
      auth.uid(),
      CASE 
        WHEN NEW.account_status = 'archived' THEN NEW.archived_reason
        ELSE NULL
      END
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for status change logging
DROP TRIGGER IF EXISTS trigger_log_org_status_change ON public.organizations;
CREATE TRIGGER trigger_log_org_status_change
  AFTER UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.log_organization_status_change();