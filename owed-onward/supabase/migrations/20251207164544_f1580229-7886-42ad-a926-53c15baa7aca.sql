-- Add company_name and preferred_contact_method columns to partner_applications
ALTER TABLE public.partner_applications 
ADD COLUMN IF NOT EXISTS company_name text,
ADD COLUMN IF NOT EXISTS preferred_contact_method text;

-- Add comment for documentation
COMMENT ON COLUMN public.partner_applications.company_name IS 'Company/business name of the applicant';
COMMENT ON COLUMN public.partner_applications.preferred_contact_method IS 'Preferred contact method: email, phone, or either';