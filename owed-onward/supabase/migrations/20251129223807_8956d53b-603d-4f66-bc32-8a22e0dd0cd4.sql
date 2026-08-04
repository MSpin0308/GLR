-- Add 'withdrawn' to case_status enum
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'withdrawn';

-- Add withdrawal_reason column to cases table
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS withdrawal_reason text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS withdrawn_at timestamp with time zone;