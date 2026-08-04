-- Allow organization owners to delete members
DROP POLICY IF EXISTS "Organization creators can manage members" ON public.organization_members;

CREATE POLICY "Organization owners can delete members" 
ON public.organization_members 
FOR DELETE 
TO authenticated
USING (
  user_created_organization(auth.uid(), organization_id)
  AND user_id != auth.uid() -- Cannot delete yourself
);

-- Allow owners to update member roles
CREATE POLICY "Organization owners can update members" 
ON public.organization_members 
FOR UPDATE 
TO authenticated
USING (user_created_organization(auth.uid(), organization_id));