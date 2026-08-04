-- Add military service fields to cases table
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS is_military_service_member boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS military_branch text,
ADD COLUMN IF NOT EXISTS military_id_number text;