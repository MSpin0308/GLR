-- Make performed_by nullable in debtor_research_log to allow edge function logging
ALTER TABLE public.debtor_research_log ALTER COLUMN performed_by DROP NOT NULL;

-- Also add default null instead of requiring a value
ALTER TABLE public.debtor_research_log ALTER COLUMN performed_by SET DEFAULT NULL;