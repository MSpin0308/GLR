-- Add RLS policies to allow admins and staff to create organizations
CREATE POLICY "Admins can create organizations" ON public.organizations
FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can create organizations" ON public.organizations
FOR INSERT WITH CHECK (has_role(auth.uid(), 'staff'::app_role));