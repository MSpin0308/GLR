-- Add foreign key from rolodex_org_roles to cases table
ALTER TABLE public.rolodex_org_roles
  ADD CONSTRAINT rolodex_org_roles_related_case_fk
  FOREIGN KEY (related_id) 
  REFERENCES public.cases(id) 
  ON DELETE CASCADE 
  NOT VALID;

-- Validate constraint in background
ALTER TABLE public.rolodex_org_roles 
  VALIDATE CONSTRAINT rolodex_org_roles_related_case_fk;