-- Function to initialize balance ledger with principal and calculated interest
CREATE OR REPLACE FUNCTION public.initialize_case_balance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_interest_rate NUMERIC;
  v_days_since_judgment INT;
  v_interest_amount NUMERIC;
  v_total_amount NUMERIC;
BEGIN
  -- Only run on INSERT
  IF TG_OP != 'INSERT' THEN
    RETURN NEW;
  END IF;
  
  -- Calculate days since judgment
  v_days_since_judgment := GREATEST(0, CURRENT_DATE - NEW.judgment_date::date);
  
  -- Get interest rate from interest_rules table based on state
  SELECT annual_rate INTO v_interest_rate
  FROM interest_rules
  WHERE state = NEW.judgment_state
  AND is_active = true
  ORDER BY effective_start DESC NULLS LAST
  LIMIT 1;
  
  -- Default to 5% if no rule found
  IF v_interest_rate IS NULL THEN
    v_interest_rate := 5.00;
  END IF;
  
  -- Calculate simple interest: Principal * (Rate/100) * (Days/365)
  v_interest_amount := ROUND(NEW.original_judgment_amount * (v_interest_rate / 100) * (v_days_since_judgment / 365.0), 2);
  v_total_amount := NEW.original_judgment_amount + v_interest_amount;
  
  -- Create initial balance ledger entry
  INSERT INTO balance_ledger (
    case_id,
    transaction_type,
    transaction_date,
    principal_amount,
    interest_amount,
    cost_amount,
    total_amount,
    balance_principal,
    balance_interest,
    balance_costs,
    balance_total,
    description
  ) VALUES (
    NEW.id,
    'opening_balance',
    CURRENT_DATE,
    NEW.original_judgment_amount,
    v_interest_amount,
    0,
    NEW.original_judgment_amount + v_interest_amount,
    NEW.original_judgment_amount,
    v_interest_amount,
    0,
    NEW.original_judgment_amount + v_interest_amount,
    'Initial balance with ' || v_days_since_judgment || ' days accrued interest at ' || v_interest_rate || '% annual rate'
  );
  
  RETURN NEW;
END;
$function$;

-- Create trigger on cases table
DROP TRIGGER IF EXISTS trigger_initialize_case_balance ON cases;

CREATE TRIGGER trigger_initialize_case_balance
AFTER INSERT ON cases
FOR EACH ROW
EXECUTE FUNCTION initialize_case_balance();