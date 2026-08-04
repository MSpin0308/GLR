-- 2. CROSS-DEBTOR TRACKING: Create master debtors table
CREATE TABLE IF NOT EXISTS public.debtors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  normalized_name TEXT NOT NULL,
  ssn_last4 TEXT,
  email TEXT,
  phone TEXT,
  first_seen_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  total_cases INTEGER DEFAULT 1,
  total_judgment_amount NUMERIC DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add debtor_master_id to cases table to link to master debtor record
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_master_id UUID REFERENCES public.debtors(id);

-- Create indexes for fast lookups (IF NOT EXISTS not supported, so we use a DO block)
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_debtors_ssn_last4') THEN
    CREATE INDEX idx_debtors_ssn_last4 ON public.debtors(ssn_last4);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_debtors_normalized_name') THEN
    CREATE INDEX idx_debtors_normalized_name ON public.debtors(normalized_name);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_cases_debtor_master_id') THEN
    CREATE INDEX idx_cases_debtor_master_id ON public.cases(debtor_master_id);
  END IF;
END $$;

-- Enable RLS on debtors table
ALTER TABLE public.debtors ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist and recreate
DROP POLICY IF EXISTS "Admin and staff can manage debtors" ON public.debtors;
DROP POLICY IF EXISTS "Creditors can view debtors linked to their cases" ON public.debtors;

CREATE POLICY "Admin and staff can manage debtors"
ON public.debtors FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));

CREATE POLICY "Creditors can view debtors linked to their cases"
ON public.debtors FOR SELECT
USING (EXISTS (
  SELECT 1 FROM cases 
  WHERE cases.debtor_master_id = debtors.id 
  AND cases.creditor_id = auth.uid()
));

-- Add bankruptcy columns to cases
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS bankruptcy_detected_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS bankruptcy_case_number TEXT;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS bankruptcy_chapter TEXT;

-- Create debtor_conflicts table to track cross-client conflicts
CREATE TABLE IF NOT EXISTS public.debtor_conflicts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  debtor_master_id UUID NOT NULL REFERENCES public.debtors(id),
  new_case_id UUID NOT NULL REFERENCES public.cases(id),
  existing_case_id UUID NOT NULL REFERENCES public.cases(id),
  conflict_type TEXT NOT NULL DEFAULT 'active_enforcement',
  status TEXT NOT NULL DEFAULT 'pending',
  notified_at TIMESTAMP WITH TIME ZONE,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolution_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on debtor_conflicts
ALTER TABLE public.debtor_conflicts ENABLE ROW LEVEL SECURITY;

-- Drop and recreate policies for debtor_conflicts
DROP POLICY IF EXISTS "Admin and staff can manage conflicts" ON public.debtor_conflicts;
DROP POLICY IF EXISTS "Creditors can view conflicts for their cases" ON public.debtor_conflicts;

CREATE POLICY "Admin and staff can manage conflicts"
ON public.debtor_conflicts FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));

CREATE POLICY "Creditors can view conflicts for their cases"
ON public.debtor_conflicts FOR SELECT
USING (EXISTS (
  SELECT 1 FROM cases 
  WHERE cases.id = debtor_conflicts.new_case_id 
  AND cases.creditor_id = auth.uid()
));

-- Function to normalize debtor names for matching
CREATE OR REPLACE FUNCTION public.normalize_debtor_name(name TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  RETURN LOWER(TRIM(REGEXP_REPLACE(name, '[^a-zA-Z0-9 ]', '', 'g')));
END;
$$;

-- Function to find or create master debtor record
CREATE OR REPLACE FUNCTION public.find_or_create_master_debtor(
  p_name TEXT,
  p_ssn_last4 TEXT DEFAULT NULL,
  p_email TEXT DEFAULT NULL,
  p_phone TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_normalized_name TEXT;
  v_debtor_id UUID;
BEGIN
  v_normalized_name := normalize_debtor_name(p_name);
  
  -- Try to find existing debtor by SSN last 4 + similar name
  IF p_ssn_last4 IS NOT NULL THEN
    SELECT id INTO v_debtor_id
    FROM debtors
    WHERE ssn_last4 = p_ssn_last4
    AND normalized_name = v_normalized_name
    LIMIT 1;
  END IF;
  
  -- If not found by SSN, try by exact normalized name + email
  IF v_debtor_id IS NULL AND p_email IS NOT NULL THEN
    SELECT id INTO v_debtor_id
    FROM debtors
    WHERE normalized_name = v_normalized_name
    AND email = LOWER(p_email)
    LIMIT 1;
  END IF;
  
  -- If still not found, create new debtor
  IF v_debtor_id IS NULL THEN
    INSERT INTO debtors (normalized_name, ssn_last4, email, phone)
    VALUES (v_normalized_name, p_ssn_last4, LOWER(p_email), p_phone)
    RETURNING id INTO v_debtor_id;
  ELSE
    -- Update total_cases count
    UPDATE debtors SET total_cases = total_cases + 1, updated_at = NOW()
    WHERE id = v_debtor_id;
  END IF;
  
  RETURN v_debtor_id;
END;
$$;

-- Function to check for debtor conflicts during intake
CREATE OR REPLACE FUNCTION public.check_debtor_conflicts(p_case_id UUID)
RETURNS TABLE(
  conflict_case_id UUID,
  conflict_case_number TEXT,
  conflict_organization_name TEXT,
  conflict_status TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_debtor_master_id UUID;
BEGIN
  -- Get the debtor_master_id for this case
  SELECT debtor_master_id INTO v_debtor_master_id
  FROM cases WHERE id = p_case_id;
  
  IF v_debtor_master_id IS NULL THEN
    RETURN;
  END IF;
  
  -- Find other active cases with the same debtor
  RETURN QUERY
  SELECT 
    c.id,
    c.case_number,
    o.name,
    c.status::TEXT
  FROM cases c
  JOIN organizations o ON c.organization_id = o.id
  WHERE c.debtor_master_id = v_debtor_master_id
  AND c.id != p_case_id
  AND c.status IN ('active', 'pending_review', 'contract_pending', 'contract_signed');
END;
$$;