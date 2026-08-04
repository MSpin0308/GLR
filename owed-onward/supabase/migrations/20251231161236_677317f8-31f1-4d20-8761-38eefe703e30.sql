-- Add fields to preserve rejection history when cases are restored
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS was_previously_rejected boolean DEFAULT false;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS previous_rejection_category text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS previous_rejection_notes text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS previous_rejection_date timestamptz;