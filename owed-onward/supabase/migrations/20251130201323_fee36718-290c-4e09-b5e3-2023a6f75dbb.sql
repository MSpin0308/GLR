-- Drop and recreate the org_type check constraint to include 'clerk'
ALTER TABLE public.rolodex_organizations 
DROP CONSTRAINT IF EXISTS rolodex_organizations_org_type_check;

ALTER TABLE public.rolodex_organizations 
ADD CONSTRAINT rolodex_organizations_org_type_check 
CHECK (org_type IN ('employer', 'bank', 'court', 'clerk', 'sheriff', 'process_server', 'agency', 'other'));