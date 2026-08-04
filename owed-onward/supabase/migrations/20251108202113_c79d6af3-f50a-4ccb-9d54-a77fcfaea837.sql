-- Phase 1: Add is_individual flag to organizations
ALTER TABLE organizations 
ADD COLUMN is_individual BOOLEAN DEFAULT false;

-- Phase 3: Create case_batches table
CREATE TABLE case_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  submitted_by UUID NOT NULL,
  batch_name TEXT,
  batch_status TEXT DEFAULT 'draft' CHECK (batch_status IN ('draft', 'submitted', 'under_review', 'approved', 'rejected', 'partial')),
  
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add batch_id to cases
ALTER TABLE cases 
ADD COLUMN batch_id UUID REFERENCES case_batches(id);

-- Enable RLS on case_batches
ALTER TABLE case_batches ENABLE ROW LEVEL SECURITY;

-- RLS Policies for case_batches
CREATE POLICY "Creditors can create batches"
ON case_batches FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.user_id = auth.uid() 
    AND om.organization_id = case_batches.organization_id
  )
);

CREATE POLICY "Creditors can view own batches"
ON case_batches FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.user_id = auth.uid() 
    AND om.organization_id = case_batches.organization_id
  )
);

CREATE POLICY "Creditors can update own draft batches"
ON case_batches FOR UPDATE
TO authenticated
USING (
  batch_status = 'draft' AND
  EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.user_id = auth.uid() 
    AND om.organization_id = case_batches.organization_id
  )
);

CREATE POLICY "Staff can view all batches"
ON case_batches FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can manage all batches"
ON case_batches FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

-- Trigger to update updated_at
CREATE TRIGGER update_case_batches_updated_at
BEFORE UPDATE ON case_batches
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();