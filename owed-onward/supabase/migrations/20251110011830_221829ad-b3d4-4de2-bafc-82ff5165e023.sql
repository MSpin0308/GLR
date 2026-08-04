-- Drop the recursive policy
DROP POLICY IF EXISTS "Members can view organization members" ON public.organization_members;

-- Create a simpler policy that allows users to view members in organizations they created or are part of
CREATE POLICY "View organization members" 
ON public.organization_members 
FOR SELECT 
TO authenticated
USING (
  user_id = auth.uid() 
  OR user_created_organization(auth.uid(), organization_id)
);