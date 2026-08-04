-- Drop existing restrictive policies on organization_members
DROP POLICY IF EXISTS "Creditors can join their own orgs" ON public.organization_members;
DROP POLICY IF EXISTS "Owners can manage members" ON public.organization_members;

-- Allow authenticated users to add themselves to organizations they created
CREATE POLICY "Users can add themselves to organizations" 
ON public.organization_members 
FOR INSERT 
TO authenticated
WITH CHECK (
  user_id = auth.uid() 
  AND EXISTS (
    SELECT 1 
    FROM organizations 
    WHERE organizations.id = organization_members.organization_id 
    AND organizations.created_by = auth.uid()
  )
);

-- Allow organization members to view other members in their organization
CREATE POLICY "Members can view organization members" 
ON public.organization_members 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM organization_members om2 
    WHERE om2.organization_id = organization_members.organization_id 
    AND om2.user_id = auth.uid()
  )
);

-- Allow organization creators to manage members
CREATE POLICY "Organization creators can manage members" 
ON public.organization_members 
FOR ALL 
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM organizations 
    WHERE organizations.id = organization_members.organization_id 
    AND organizations.created_by = auth.uid()
  )
);