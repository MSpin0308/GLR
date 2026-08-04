-- Add RLS policy for staff to read rolodex organizations
CREATE POLICY "Staff can view organizations"
ON public.rolodex_organizations
FOR SELECT
USING (has_role(auth.uid(), 'staff'::app_role));

-- Also add staff policy for contact methods
CREATE POLICY "Staff can view contact methods"
ON public.rolodex_contact_methods
FOR SELECT
USING (has_role(auth.uid(), 'staff'::app_role));

-- Add staff policy for jurisdictions
CREATE POLICY "Staff can view jurisdictions"
ON public.rolodex_jurisdictions
FOR SELECT
USING (has_role(auth.uid(), 'staff'::app_role));

-- Add staff management capability
CREATE POLICY "Staff can manage organizations"
ON public.rolodex_organizations
FOR ALL
USING (has_role(auth.uid(), 'staff'::app_role));

CREATE POLICY "Staff can manage contact methods"
ON public.rolodex_contact_methods
FOR ALL
USING (has_role(auth.uid(), 'staff'::app_role));

CREATE POLICY "Staff can manage tag links"
ON public.rolodex_tag_links
FOR ALL
USING (has_role(auth.uid(), 'staff'::app_role));