-- Allow creditors to view tag links
CREATE POLICY "Creditors can view tag links"
ON public.rolodex_tag_links
FOR SELECT
USING (has_role(auth.uid(), 'creditor'::app_role));

-- Allow any authenticated user to view tags (tag labels aren't sensitive)
CREATE POLICY "Authenticated users can view tags"
ON public.rolodex_tags
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Also allow creditors to view tags
CREATE POLICY "Creditors can view tags"
ON public.rolodex_tags
FOR SELECT
USING (has_role(auth.uid(), 'creditor'::app_role));