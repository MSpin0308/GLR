-- Update partner_invitations status check constraint to include 'archived'
ALTER TABLE public.partner_invitations DROP CONSTRAINT IF EXISTS partner_invitations_status_check;
ALTER TABLE public.partner_invitations ADD CONSTRAINT partner_invitations_status_check 
  CHECK (status = ANY (ARRAY['pending', 'accepted', 'expired', 'cancelled', 'archived']));