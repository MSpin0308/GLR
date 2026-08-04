-- Add screening questions columns to leads table
ALTER TABLE public.leads 
ADD COLUMN IF NOT EXISTS knows_debtor_address TEXT CHECK (knows_debtor_address IN ('yes', 'no', 'unsure')),
ADD COLUMN IF NOT EXISTS knows_debtor_employer TEXT CHECK (knows_debtor_employer IN ('yes', 'no', 'unsure')),
ADD COLUMN IF NOT EXISTS debtor_bankruptcy_status TEXT CHECK (debtor_bankruptcy_status IN ('yes', 'no', 'unknown')),
ADD COLUMN IF NOT EXISTS previous_collection_attempts BOOLEAN DEFAULT NULL;

-- Add screening questions columns to bulk_case_submissions table
ALTER TABLE public.bulk_case_submissions 
ADD COLUMN IF NOT EXISTS knows_debtor_address TEXT CHECK (knows_debtor_address IN ('yes', 'no', 'unsure')),
ADD COLUMN IF NOT EXISTS knows_debtor_employer TEXT CHECK (knows_debtor_employer IN ('yes', 'no', 'unsure')),
ADD COLUMN IF NOT EXISTS debtor_bankruptcy_status TEXT CHECK (debtor_bankruptcy_status IN ('yes', 'no', 'unknown')),
ADD COLUMN IF NOT EXISTS previous_collection_attempts BOOLEAN DEFAULT NULL,
ADD COLUMN IF NOT EXISTS partner_type_interest TEXT CHECK (partner_type_interest IN ('client', 'referral', 'both'));

-- Update the lead score calculation function to include screening bonus points
CREATE OR REPLACE FUNCTION public.calculate_lead_score(p_judgment_amount numeric, p_state text, p_client_type text, p_judgment_date date, p_ft_medium text)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
DECLARE
  amount_pts INT := 0;
  state_pts INT := 0;
  client_pts INT := 0;
  recency_pts INT := 0;
  source_pts INT := 0;
  days_since_judgment INT;
BEGIN
  -- Judgment amount points
  IF p_judgment_amount >= 15000 THEN amount_pts := 35;
  ELSIF p_judgment_amount >= 7500 THEN amount_pts := 25;
  ELSIF p_judgment_amount >= 3000 THEN amount_pts := 15;
  ELSE amount_pts := 5;
  END IF;

  -- State points
  CASE UPPER(COALESCE(p_state, ''))
    WHEN 'MI', 'MICHIGAN' THEN state_pts := 15;
    WHEN 'MN', 'MINNESOTA' THEN state_pts := 15;
    WHEN 'IN', 'INDIANA' THEN state_pts := 10;
    WHEN 'WI', 'WISCONSIN' THEN state_pts := 10;
    WHEN 'IL', 'ILLINOIS' THEN state_pts := 8;
    ELSE state_pts := 5;
  END CASE;

  -- Client type points
  CASE LOWER(COALESCE(p_client_type, ''))
    WHEN 'law_firms', 'investors', 'lenders', 'attorney' THEN client_pts := 20;
    WHEN 'landlords', 'small_business', 'contractors', 'medical', 'government' THEN client_pts := 12;
    WHEN 'individuals' THEN client_pts := 8;
    ELSE client_pts := 5;
  END CASE;

  -- Recency points (days since judgment)
  IF p_judgment_date IS NOT NULL THEN
    days_since_judgment := CURRENT_DATE - p_judgment_date;
    IF days_since_judgment <= 90 THEN recency_pts := 15;
    ELSIF days_since_judgment <= 365 THEN recency_pts := 10;
    ELSIF days_since_judgment <= 1095 THEN recency_pts := 6;
    ELSE recency_pts := 2;
    END IF;
  ELSE
    recency_pts := 2;
  END IF;

  -- Source attribution points
  CASE LOWER(COALESCE(p_ft_medium, ''))
    WHEN 'organic', 'referral' THEN source_pts := 10;
    WHEN '(none)', 'email' THEN source_pts := 6;
    WHEN 'paid_social', 'cpc' THEN source_pts := 4;
    ELSE source_pts := 4;
  END CASE;

  RETURN amount_pts + state_pts + client_pts + recency_pts + source_pts;
END;
$function$;

-- Create a new function to calculate bulk submission lead score
CREATE OR REPLACE FUNCTION public.calculate_bulk_lead_score(
  p_estimated_case_count integer,
  p_total_judgment_value text,
  p_client_type text,
  p_state text
)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
AS $function$
DECLARE
  volume_pts INT := 0;
  value_pts INT := 0;
  client_pts INT := 0;
  state_pts INT := 0;
  parsed_value NUMERIC;
BEGIN
  -- Volume points (case count)
  IF p_estimated_case_count >= 100 THEN volume_pts := 30;
  ELSIF p_estimated_case_count >= 50 THEN volume_pts := 25;
  ELSIF p_estimated_case_count >= 20 THEN volume_pts := 20;
  ELSIF p_estimated_case_count >= 10 THEN volume_pts := 15;
  ELSIF p_estimated_case_count >= 5 THEN volume_pts := 10;
  ELSE volume_pts := 5;
  END IF;

  -- Value points (try to parse the value)
  BEGIN
    parsed_value := REGEXP_REPLACE(COALESCE(p_total_judgment_value, '0'), '[^0-9.]', '', 'g')::NUMERIC;
    IF parsed_value >= 500000 THEN value_pts := 25;
    ELSIF parsed_value >= 100000 THEN value_pts := 20;
    ELSIF parsed_value >= 50000 THEN value_pts := 15;
    ELSIF parsed_value >= 10000 THEN value_pts := 10;
    ELSE value_pts := 5;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    value_pts := 5;
  END;

  -- Client type points
  CASE LOWER(COALESCE(p_client_type, ''))
    WHEN 'law_firms', 'investors', 'lenders', 'attorney' THEN client_pts := 25;
    WHEN 'landlords', 'small_business', 'contractors', 'medical', 'government' THEN client_pts := 15;
    WHEN 'individuals' THEN client_pts := 8;
    ELSE client_pts := 5;
  END CASE;

  -- State points
  CASE UPPER(COALESCE(p_state, ''))
    WHEN 'MI', 'MICHIGAN' THEN state_pts := 15;
    WHEN 'MN', 'MINNESOTA' THEN state_pts := 15;
    WHEN 'IN', 'INDIANA' THEN state_pts := 10;
    WHEN 'WI', 'WISCONSIN' THEN state_pts := 10;
    WHEN 'IL', 'ILLINOIS' THEN state_pts := 8;
    ELSE state_pts := 5;
  END CASE;

  RETURN volume_pts + value_pts + client_pts + state_pts;
END;
$function$;

-- Create trigger to auto-calculate bulk submission lead score
CREATE OR REPLACE FUNCTION public.trigger_calculate_bulk_lead_score()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.lead_score := calculate_bulk_lead_score(
    NEW.estimated_case_count,
    NEW.total_judgment_value,
    NEW.client_type,
    NEW.state
  );
  RETURN NEW;
END;
$function$;

-- Drop existing trigger if any then create
DROP TRIGGER IF EXISTS set_bulk_lead_score ON public.bulk_case_submissions;

CREATE TRIGGER set_bulk_lead_score
  BEFORE INSERT OR UPDATE ON public.bulk_case_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_calculate_bulk_lead_score();