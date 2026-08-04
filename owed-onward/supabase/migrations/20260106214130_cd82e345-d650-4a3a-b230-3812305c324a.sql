-- Add wage garnishment intelligence fields to debtor_assets
ALTER TABLE public.debtor_assets 
ADD COLUMN IF NOT EXISTS has_existing_garnishment boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS garnishment_priority integer,
ADD COLUMN IF NOT EXISTS public_assistance_recipient boolean DEFAULT false;

-- Add enforcement-related fields to cases table
ALTER TABLE public.cases
ADD COLUMN IF NOT EXISTS is_child_support_judgment boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS judgment_docketed boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS judgment_docketed_date date,
ADD COLUMN IF NOT EXISTS judgment_docketed_county text;

-- Add comments for documentation
COMMENT ON COLUMN public.debtor_assets.has_existing_garnishment IS 'Whether employer already has garnishments on this debtor';
COMMENT ON COLUMN public.debtor_assets.garnishment_priority IS 'Position in garnishment queue if multiple exist';
COMMENT ON COLUMN public.debtor_assets.public_assistance_recipient IS 'If true, debtor may have full/partial wage exemption';
COMMENT ON COLUMN public.cases.is_child_support_judgment IS 'Child support judgments have different withholding limits';
COMMENT ON COLUMN public.cases.judgment_docketed IS 'Whether judgment has been docketed/transcribed';
COMMENT ON COLUMN public.cases.judgment_docketed_date IS 'Date judgment was docketed';
COMMENT ON COLUMN public.cases.judgment_docketed_county IS 'County where judgment was docketed';