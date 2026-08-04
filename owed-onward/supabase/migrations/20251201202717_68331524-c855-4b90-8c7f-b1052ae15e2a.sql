-- Create trigger to auto-calculate verification scores when intelligence leads change

-- Function to trigger score recalculation
CREATE OR REPLACE FUNCTION trigger_score_recalculation()
RETURNS TRIGGER AS $$
BEGIN
  -- Log that a trigger is firing
  RAISE NOTICE 'Score recalculation triggered for case_id: %', COALESCE(NEW.case_id, OLD.case_id);
  
  -- Update the last_calculated_at to signal recalc needed
  UPDATE debtor_verification_scores
  SET last_calculated_at = NOW() - INTERVAL '1 hour'
  WHERE case_id = COALESCE(NEW.case_id, OLD.case_id);
  
  -- If no score record exists, create a placeholder
  IF NOT FOUND THEN
    INSERT INTO debtor_verification_scores (case_id)
    VALUES (COALESCE(NEW.case_id, OLD.case_id))
    ON CONFLICT (case_id) DO NOTHING;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger on intelligence leads changes
DROP TRIGGER IF EXISTS recalculate_score_on_lead_change ON debtor_intelligence_leads;
CREATE TRIGGER recalculate_score_on_lead_change
  AFTER INSERT OR UPDATE OR DELETE ON debtor_intelligence_leads
  FOR EACH ROW
  EXECUTE FUNCTION trigger_score_recalculation();

-- Trigger on assets changes
DROP TRIGGER IF EXISTS recalculate_score_on_asset_change ON debtor_assets;
CREATE TRIGGER recalculate_score_on_asset_change
  AFTER INSERT OR UPDATE OR DELETE ON debtor_assets
  FOR EACH ROW
  EXECUTE FUNCTION trigger_score_recalculation();

-- Function to auto-generate aliases when case becomes active
CREATE OR REPLACE FUNCTION auto_generate_aliases_on_case_active()
RETURNS TRIGGER AS $$
BEGIN
  -- Only trigger if case just became active and has a debtor name
  IF NEW.status = 'active' AND (OLD.status IS NULL OR OLD.status != 'active') AND NEW.debtor_name IS NOT NULL THEN
    RAISE NOTICE 'Auto-generating aliases for case_id: % (debtor: %)', NEW.id, NEW.debtor_name;
    
    -- Create a debtor profile entry if it doesn't exist
    INSERT INTO debtor_profiles (case_id, aliases)
    VALUES (NEW.id, '[]'::jsonb)
    ON CONFLICT (case_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger to auto-generate aliases when case becomes active
DROP TRIGGER IF EXISTS auto_generate_aliases_trigger ON cases;
CREATE TRIGGER auto_generate_aliases_trigger
  AFTER INSERT OR UPDATE ON cases
  FOR EACH ROW
  WHEN (NEW.status = 'active')
  EXECUTE FUNCTION auto_generate_aliases_on_case_active();