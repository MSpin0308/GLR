-- Create enum for organization member roles
CREATE TYPE organization_role AS ENUM ('owner', 'admin', 'member');

-- Add role column to organization_members
ALTER TABLE organization_members 
ADD COLUMN IF NOT EXISTS role organization_role NOT NULL DEFAULT 'member';

-- Set existing organization creators as owners
UPDATE organization_members om
SET role = 'owner'
FROM organizations o
WHERE om.organization_id = o.id 
AND om.user_id = o.created_by
AND om.role = 'member';

-- Create team invitations table
CREATE TABLE IF NOT EXISTS team_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role organization_role NOT NULL DEFAULT 'member',
  invited_by UUID NOT NULL REFERENCES auth.users(id),
  invitation_token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending',
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  accepted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Enable RLS on team_invitations
ALTER TABLE team_invitations ENABLE ROW LEVEL SECURITY;

-- Policy: Organization members can view their org's invitations
CREATE POLICY "View organization invitations"
ON team_invitations
FOR SELECT
TO authenticated
USING (user_created_organization(auth.uid(), organization_id));

-- Policy: Organization owners/admins can create invitations
CREATE POLICY "Owners and admins can invite members"
ON team_invitations
FOR INSERT
TO authenticated
WITH CHECK (
  invited_by = auth.uid()
  AND EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_id = team_invitations.organization_id
    AND user_id = auth.uid()
    AND role IN ('owner', 'admin')
  )
);

-- Policy: Anyone can view invitation by token (for acceptance)
CREATE POLICY "View invitation by token"
ON team_invitations
FOR SELECT
TO authenticated
USING (status = 'pending' AND expires_at > NOW());

-- Add index on invitation token for fast lookups
CREATE INDEX idx_team_invitations_token ON team_invitations(invitation_token);
CREATE INDEX idx_team_invitations_email ON team_invitations(email);
CREATE INDEX idx_team_invitations_org ON team_invitations(organization_id);