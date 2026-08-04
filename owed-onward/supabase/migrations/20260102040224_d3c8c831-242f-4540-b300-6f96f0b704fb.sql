-- Add admin signature tracking columns to documents table
ALTER TABLE public.documents 
ADD COLUMN IF NOT EXISTS admin_approved_at timestamptz,
ADD COLUMN IF NOT EXISTS admin_approved_by uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS admin_signature_data jsonb,
ADD COLUMN IF NOT EXISTS signer_name text,
ADD COLUMN IF NOT EXISTS signer_ip text;

-- Add comments for clarity
COMMENT ON COLUMN public.documents.admin_approved_at IS 'When admin reviewed and approved the signed document';
COMMENT ON COLUMN public.documents.admin_approved_by IS 'Admin user who approved the signed document';
COMMENT ON COLUMN public.documents.admin_signature_data IS 'Admin counter-signature data if applicable';
COMMENT ON COLUMN public.documents.signer_name IS 'Full name entered by signer during signing';
COMMENT ON COLUMN public.documents.signer_ip IS 'IP address of signer if captured';