-- Create a security definer function to check if user created an organization
CREATE OR REPLACE FUNCTION public.user_created_organization(_user_id uuid, _org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organizations
    WHERE id = _org_id
    AND created_by = _user_id
  )
$$;

-- Create a security definer function to check if user is member of an organization
CREATE OR REPLACE FUNCTION public.user_is_org_member(_user_id uuid, _org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members
    WHERE organization_id = _org_id
    AND user_id = _user_id
  )
$$;

-- Drop and recreate the organizations policies using the security definer function
DROP POLICY IF EXISTS "Users can view their organizations" ON public.organizations;

CREATE POLICY "Users can view their organizations" 
ON public.organizations 
FOR SELECT 
TO authenticated
USING (
  created_by = auth.uid() 
  OR user_is_org_member(auth.uid(), id)
);

-- Drop and recreate organization_members INSERT policy
DROP POLICY IF EXISTS "Users can add themselves to organizations" ON public.organization_members;

CREATE POLICY "Users can add themselves to organizations" 
ON public.organization_members 
FOR INSERT 
TO authenticated
WITH CHECK (
  user_id = auth.uid() 
  AND user_created_organization(auth.uid(), organization_id)
);

-- Update the organization creators policy to use the function
DROP POLICY IF EXISTS "Organization creators can manage members" ON public.organization_members;

CREATE POLICY "Organization creators can manage members" 
ON public.organization_members 
FOR ALL 
TO authenticated
USING (user_created_organization(auth.uid(), organization_id));