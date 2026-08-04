-- Add archive columns to partner_invitations table
ALTER TABLE public.partner_invitations
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS archived_reason TEXT;