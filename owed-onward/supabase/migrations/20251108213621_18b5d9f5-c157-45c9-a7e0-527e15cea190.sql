-- Allow public read access to pricing plans (not sensitive data)
DROP POLICY IF EXISTS "All authenticated users can view pricing plans" ON pricing_plans;

CREATE POLICY "Anyone can view active pricing plans"
  ON pricing_plans
  FOR SELECT
  USING (is_active = true);