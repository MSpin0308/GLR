-- Add RLS policy for admins to update organizations
CREATE POLICY "Admins can update all organizations"
ON public.organizations
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Add RLS policy for staff to update organizations (if needed for archiving)
CREATE POLICY "Staff can update all organizations"
ON public.organizations
FOR UPDATE
USING (has_role(auth.uid(), 'staff'::app_role))
WITH CHECK (has_role(auth.uid(), 'staff'::app_role));