-- Fix payment_plans RLS policies
CREATE POLICY "Creditors view payment plans for their org's cases"
  ON public.payment_plans FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.cases c
      INNER JOIN public.organization_members om ON om.organization_id = c.organization_id
      WHERE c.id = payment_plans.case_id
        AND om.user_id = auth.uid()
    )
  );

CREATE POLICY "Debtors view their own payment plans"
  ON public.payment_plans FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.cases c
      WHERE c.id = payment_plans.case_id
        AND c.debtor_id = auth.uid()
    )
  );

CREATE POLICY "Staff manage payment plans for their org"
  ON public.payment_plans FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.cases c
      INNER JOIN public.organization_members om ON om.organization_id = c.organization_id
      WHERE c.id = payment_plans.case_id
        AND om.user_id = auth.uid()
    )
  );

-- Tighten cases table RLS to enforce org-level isolation
-- Drop existing policies that may be too permissive
DROP POLICY IF EXISTS "Creditors view cases for their organization" ON public.cases;
DROP POLICY IF EXISTS "Staff view cases for their organization" ON public.cases;
DROP POLICY IF EXISTS "Creditors create cases for their organization" ON public.cases;
DROP POLICY IF EXISTS "Staff update cases for their organization" ON public.cases;

-- Recreate with explicit org isolation via organization_members
CREATE POLICY "Creditors view only their org cases"
  ON public.cases FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.user_id = auth.uid()
        AND om.organization_id = cases.organization_id
    )
  );

CREATE POLICY "Creditors create cases for their org only"
  ON public.cases FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.user_id = auth.uid()
        AND om.organization_id = cases.organization_id
    )
  );

CREATE POLICY "Staff update their org cases only"
  ON public.cases FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.user_id = auth.uid()
        AND om.organization_id = cases.organization_id
    )
  );

-- Add audit trigger for payment_plans (missing from previous setup)
DROP TRIGGER IF EXISTS audit_payment_plans ON public.payment_plans;
CREATE TRIGGER audit_payment_plans
  AFTER INSERT OR UPDATE OR DELETE ON public.payment_plans
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();