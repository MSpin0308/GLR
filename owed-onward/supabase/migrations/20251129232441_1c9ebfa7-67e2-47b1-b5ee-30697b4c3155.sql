-- Create case_supplements table for creditor-submitted updates
CREATE TABLE public.case_supplements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  submitted_by UUID REFERENCES auth.users(id),
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Type of supplement
  supplement_type TEXT NOT NULL, -- 'debtor_info_update', 'new_asset_info', 'address_change', 'employment_info', 'contact_update', 'other'
  
  -- The submitted data
  title TEXT NOT NULL,
  description TEXT,
  data JSONB DEFAULT '{}',
  
  -- Review status
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  admin_notes TEXT,
  
  -- If approved, what changed
  applied_changes JSONB,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.case_supplements ENABLE ROW LEVEL SECURITY;

-- Creditors can insert supplements for cases in their organization
CREATE POLICY "Creditors can insert supplements for their cases"
ON case_supplements
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM cases c
    JOIN organization_members om ON om.organization_id = c.organization_id
    WHERE c.id = case_supplements.case_id
    AND om.user_id = auth.uid()
  )
);

-- Creditors can view supplements for their organization's cases
CREATE POLICY "Creditors can view their case supplements"
ON case_supplements
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM cases c
    JOIN organization_members om ON om.organization_id = c.organization_id
    WHERE c.id = case_supplements.case_id
    AND om.user_id = auth.uid()
  )
);

-- Admin and staff can view all supplements
CREATE POLICY "Admin and staff can view all supplements"
ON case_supplements
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role)
);

-- Admin and staff can update supplements (for approval/rejection)
CREATE POLICY "Admin and staff can update supplements"
ON case_supplements
FOR UPDATE
USING (
  has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role)
);

-- Add RLS policy for creditors to update their pending cases
CREATE POLICY "Creditors can update pending cases"
ON cases
FOR UPDATE
USING (
  status = 'pending_review' AND
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.organization_id = cases.organization_id 
    AND om.user_id = auth.uid()
  )
)
WITH CHECK (
  status = 'pending_review' AND
  EXISTS (
    SELECT 1 FROM organization_members om 
    WHERE om.organization_id = cases.organization_id 
    AND om.user_id = auth.uid()
  )
);

-- Create updated_at trigger for case_supplements
CREATE TRIGGER update_case_supplements_updated_at
BEFORE UPDATE ON case_supplements
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();