-- Add partner application enhanced fields to bulk_case_submissions
ALTER TABLE bulk_case_submissions
ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id),
ADD COLUMN IF NOT EXISTS years_in_business TEXT,
ADD COLUMN IF NOT EXISTS business_ein TEXT,
ADD COLUMN IF NOT EXISTS business_website TEXT,
ADD COLUMN IF NOT EXISTS professional_license_number TEXT,
ADD COLUMN IF NOT EXISTS professional_license_state TEXT,
ADD COLUMN IF NOT EXISTS estimated_annual_volume TEXT,
ADD COLUMN IF NOT EXISTS business_references JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS trust_score NUMERIC(5,2),
ADD COLUMN IF NOT EXISTS verification_results JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS rejection_reason_category TEXT,
ADD COLUMN IF NOT EXISTS rejection_reason_details TEXT,
ADD COLUMN IF NOT EXISTS improvement_suggestions TEXT,
ADD COLUMN IF NOT EXISTS can_reapply BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS rejection_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS application_source TEXT DEFAULT 'dashboard',
ADD COLUMN IF NOT EXISTS withdrawn_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS withdrawn_reason TEXT;

-- Create index for faster lookups by organization
CREATE INDEX IF NOT EXISTS idx_bulk_submissions_org_id ON bulk_case_submissions(organization_id);

-- Create index for partner application queries
CREATE INDEX IF NOT EXISTS idx_bulk_submissions_status_notes ON bulk_case_submissions(status) WHERE notes ILIKE '%master agreement%';

-- Add RLS policy for users to view their own applications
CREATE POLICY "Users can view their organization applications"
ON bulk_case_submissions
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- Add RLS policy for users to withdraw their own applications
CREATE POLICY "Users can update their organization applications"
ON bulk_case_submissions
FOR UPDATE
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

COMMENT ON COLUMN bulk_case_submissions.trust_score IS 'AI-calculated trust score 0-100 for partner applications';
COMMENT ON COLUMN bulk_case_submissions.verification_results IS 'JSON results from AI verification: website_verified, license_verified, business_found, online_presence, red_flags, ai_analysis';
COMMENT ON COLUMN bulk_case_submissions.rejection_count IS 'Number of times application has been rejected (max 3 before manual review required)';
COMMENT ON COLUMN bulk_case_submissions.withdrawn_at IS 'Timestamp when applicant withdrew their application';