-- Fix search_path security issue for the newly created function (using CREATE OR REPLACE)
CREATE OR REPLACE FUNCTION update_verification_scores_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;