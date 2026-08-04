-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "Creditors can create organizations" ON public.organizations;

-- Create a more flexible policy that allows authenticated users to create organizations
CREATE POLICY "Authenticated users can create organizations" 
ON public.organizations 
FOR INSERT 
TO authenticated
WITH CHECK (created_by = auth.uid());

-- Update the SELECT policy to be clearer
DROP POLICY IF EXISTS "Creditors can view own orgs" ON public.organizations;

CREATE POLICY "Users can view their organizations" 
ON public.organizations 
FOR SELECT 
TO authenticated
USING (
  created_by = auth.uid() 
  OR EXISTS (
    SELECT 1 
    FROM organization_members 
    WHERE organization_members.organization_id = organizations.id 
    AND organization_members.user_id = auth.uid()
  )
);