-- Add INSERT policy for creditors to create debtor profiles for their cases
CREATE POLICY "Creditors can insert debtor profiles for their cases"
ON debtor_profiles
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM cases c
    JOIN organization_members om ON om.organization_id = c.organization_id
    WHERE c.id = debtor_profiles.case_id
    AND om.user_id = auth.uid()
  )
);

-- Also add UPDATE policy for creditors to update their own case debtor profiles
CREATE POLICY "Creditors can update their own case debtor profiles"
ON debtor_profiles
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM cases c
    JOIN organization_members om ON om.organization_id = c.organization_id
    WHERE c.id = debtor_profiles.case_id
    AND om.user_id = auth.uid()
  )
);