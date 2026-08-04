-- Add lead_score column to leads table
ALTER TABLE leads ADD COLUMN IF NOT EXISTS lead_score INT;

-- Create function to calculate lead score
CREATE OR REPLACE FUNCTION calculate_lead_score(
  p_judgment_amount NUMERIC,
  p_state TEXT,
  p_client_type TEXT,
  p_judgment_date DATE,
  p_ft_medium TEXT
) RETURNS INT AS $$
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
$$ LANGUAGE plpgsql IMMUTABLE;

-- Update all existing leads with calculated scores
UPDATE leads
SET lead_score = calculate_lead_score(
  CAST(judgment_amount AS NUMERIC),
  state,
  client_type,
  judgment_date,
  ft_medium
);

-- Create trigger to auto-calculate score on insert/update
CREATE OR REPLACE FUNCTION trigger_calculate_lead_score()
RETURNS TRIGGER AS $$
BEGIN
  NEW.lead_score := calculate_lead_score(
    CAST(NEW.judgment_amount AS NUMERIC),
    NEW.state,
    NEW.client_type,
    NEW.judgment_date,
    NEW.ft_medium
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS leads_score_trigger ON leads;
CREATE TRIGGER leads_score_trigger
  BEFORE INSERT OR UPDATE ON leads
  FOR EACH ROW
  EXECUTE FUNCTION trigger_calculate_lead_score();