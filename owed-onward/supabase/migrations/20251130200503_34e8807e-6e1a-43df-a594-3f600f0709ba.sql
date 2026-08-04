-- Add missing policy for creditors to view jurisdictions
CREATE POLICY "Creditors can view jurisdictions"
ON public.rolodex_jurisdictions
FOR SELECT
USING (has_role(auth.uid(), 'creditor'::app_role));

-- Also ensure any authenticated user can view jurisdictions (they're not sensitive)
CREATE POLICY "Authenticated users can view jurisdictions"
ON public.rolodex_jurisdictions
FOR SELECT
USING (auth.uid() IS NOT NULL);