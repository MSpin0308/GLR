-- Create partner_invitations table for tracking invitation tokens, sent timestamps, and conversion tracking
CREATE TABLE public.partner_invitations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  invitation_token TEXT NOT NULL UNIQUE,
  invited_by UUID REFERENCES auth.users(id),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  reminder_count INTEGER DEFAULT 0,
  last_reminder_sent_at TIMESTAMP WITH TIME ZONE,
  accepted_at TIMESTAMP WITH TIME ZONE,
  accepted_by UUID REFERENCES auth.users(id),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster lookups by token
CREATE INDEX idx_partner_invitations_token ON public.partner_invitations(invitation_token);

-- Create index for organization lookups
CREATE INDEX idx_partner_invitations_org ON public.partner_invitations(organization_id);

-- Create index for status filtering
CREATE INDEX idx_partner_invitations_status ON public.partner_invitations(status);

-- Enable RLS
ALTER TABLE public.partner_invitations ENABLE ROW LEVEL SECURITY;

-- Admin and staff can manage all partner invitations
CREATE POLICY "Admin and staff can manage partner invitations" 
  ON public.partner_invitations 
  FOR ALL 
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));

-- Partners can view their own invitations
CREATE POLICY "Partners can view their own invitations" 
  ON public.partner_invitations 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.organization_id = partner_invitations.organization_id 
    AND om.user_id = auth.uid()
  ));

-- Create trigger for updated_at
CREATE TRIGGER update_partner_invitations_updated_at
  BEFORE UPDATE ON public.partner_invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add comment for documentation
COMMENT ON TABLE public.partner_invitations IS 'Tracks partner invitation tokens, expiry, and conversion status';