-- Step 1: Add columns to cases table
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS interest_rule_id uuid REFERENCES public.interest_rules(id),
ADD COLUMN IF NOT EXISTS judgment_expires_at date,
ADD COLUMN IF NOT EXISTS renewal_reminder_sent boolean DEFAULT false;

-- Step 2: Create function to auto-assign interest rule based on state
CREATE OR REPLACE FUNCTION public.auto_assign_interest_rule()
RETURNS TRIGGER AS $$
DECLARE
  v_rule_id UUID;
BEGIN
  SELECT id INTO v_rule_id
  FROM public.interest_rules
  WHERE state = NEW.judgment_state
  AND is_active = true
  ORDER BY effective_start DESC NULLS LAST
  LIMIT 1;
  
  IF v_rule_id IS NOT NULL THEN
    NEW.interest_rule_id := v_rule_id;
  END IF;
  
  CASE NEW.judgment_state
    WHEN 'MI' THEN NEW.judgment_expires_at := NEW.judgment_date::date + INTERVAL '10 years';
    WHEN 'IN' THEN NEW.judgment_expires_at := NEW.judgment_date::date + INTERVAL '20 years';
    WHEN 'IL' THEN NEW.judgment_expires_at := NEW.judgment_date::date + INTERVAL '7 years';
    WHEN 'WI' THEN NEW.judgment_expires_at := NEW.judgment_date::date + INTERVAL '20 years';
    WHEN 'MN' THEN NEW.judgment_expires_at := NEW.judgment_date::date + INTERVAL '10 years';
    ELSE NEW.judgment_expires_at := NEW.judgment_date::date + INTERVAL '10 years';
  END CASE;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS auto_assign_interest_rule_trigger ON public.cases;
CREATE TRIGGER auto_assign_interest_rule_trigger
BEFORE INSERT ON public.cases
FOR EACH ROW
EXECUTE FUNCTION public.auto_assign_interest_rule();

-- Step 3: Backfill existing cases
UPDATE public.cases c
SET 
  interest_rule_id = (
    SELECT id FROM public.interest_rules 
    WHERE state = c.judgment_state AND is_active = true 
    ORDER BY effective_start DESC NULLS LAST LIMIT 1
  ),
  judgment_expires_at = CASE c.judgment_state
    WHEN 'MI' THEN c.judgment_date::date + INTERVAL '10 years'
    WHEN 'IN' THEN c.judgment_date::date + INTERVAL '20 years'
    WHEN 'IL' THEN c.judgment_date::date + INTERVAL '7 years'
    WHEN 'WI' THEN c.judgment_date::date + INTERVAL '20 years'
    WHEN 'MN' THEN c.judgment_date::date + INTERVAL '10 years'
    ELSE c.judgment_date::date + INTERVAL '10 years'
  END
WHERE interest_rule_id IS NULL OR judgment_expires_at IS NULL;

-- Step 4: Create garnishment renewal trigger
CREATE OR REPLACE FUNCTION public.auto_calculate_garnishment_renewal()
RETURNS TRIGGER AS $$
DECLARE
  v_state TEXT;
  v_renewal_days INT;
BEGIN
  IF NEW.action_type = 'wage_garnishment' AND NEW.served_at IS NOT NULL AND NEW.renewal_due_date IS NULL THEN
    SELECT judgment_state INTO v_state FROM public.cases WHERE id = NEW.case_id;
    
    CASE v_state
      WHEN 'MI' THEN v_renewal_days := 182;
      WHEN 'WI' THEN v_renewal_days := 91;
      WHEN 'IN' THEN v_renewal_days := 365;
      WHEN 'IL' THEN v_renewal_days := 56;
      WHEN 'MN' THEN v_renewal_days := 70;
      ELSE v_renewal_days := 180;
    END CASE;
    
    NEW.renewal_due_date := NEW.served_at::date + (v_renewal_days || ' days')::interval;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS auto_calculate_garnishment_renewal_trigger ON public.enforcement_actions;
CREATE TRIGGER auto_calculate_garnishment_renewal_trigger
BEFORE INSERT OR UPDATE ON public.enforcement_actions
FOR EACH ROW
EXECUTE FUNCTION public.auto_calculate_garnishment_renewal();

-- Step 5: Create interest calculation view
CREATE OR REPLACE VIEW public.v_case_interest_calculation AS
SELECT 
  c.id AS case_id,
  c.case_number,
  c.original_judgment_amount,
  c.judgment_date,
  c.judgment_state,
  c.judgment_expires_at,
  ir.annual_rate,
  ir.compounding,
  (CURRENT_DATE - c.judgment_date::date) AS days_since_judgment,
  ROUND(
    c.original_judgment_amount * (COALESCE(ir.annual_rate, 5) / 100 / 365) * 
    (CURRENT_DATE - c.judgment_date::date),
    2
  ) AS calculated_interest,
  ROUND(
    c.original_judgment_amount + 
    (c.original_judgment_amount * (COALESCE(ir.annual_rate, 5) / 100 / 365) * 
    (CURRENT_DATE - c.judgment_date::date)),
    2
  ) AS total_with_interest,
  (c.judgment_expires_at - CURRENT_DATE) AS days_until_expiration,
  CASE WHEN (c.judgment_expires_at - CURRENT_DATE) < 365 THEN true ELSE false END AS renewal_warning
FROM public.cases c
LEFT JOIN public.interest_rules ir ON c.interest_rule_id = ir.id;

GRANT SELECT ON public.v_case_interest_calculation TO authenticated;