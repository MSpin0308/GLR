-- Add source column to partner_applications to track where applications came from
ALTER TABLE partner_applications 
ADD COLUMN IF NOT EXISTS source text DEFAULT 'lead_form';

-- Add comment for documentation
COMMENT ON COLUMN partner_applications.source IS 'Source of partner application: lead_form, portal_signup, or manual';