-- Add 'archived' to case_status enum
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'archived';

-- Add archive tracking columns to cases table
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS archived_reason TEXT,
ADD COLUMN IF NOT EXISTS archived_from_status TEXT,
ADD COLUMN IF NOT EXISTS archived_by UUID REFERENCES auth.users(id);

-- Add archive tracking columns to partner_applications table  
ALTER TABLE public.partner_applications
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS archived_reason TEXT,
ADD COLUMN IF NOT EXISTS archived_from_status TEXT;