-- Phase 4: Security & Ops Hardening

-- =====================================================================
-- 1. RLS POLICIES FOR PAYMENT_PLANS
-- =====================================================================

-- Enable RLS (already enabled, but explicit)
ALTER TABLE public.payment_plans ENABLE ROW LEVEL SECURITY;

-- Debtors can view and manage their own payment plans
CREATE POLICY "Debtors can view own payment plans"
ON public.payment_plans
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.cases
    WHERE cases.id = payment_plans.case_id
    AND cases.debtor_id = auth.uid()
  )
);

CREATE POLICY "Debtors can create payment plans for own cases"
ON public.payment_plans
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.cases
    WHERE cases.id = payment_plans.case_id
    AND cases.debtor_id = auth.uid()
  )
);

CREATE POLICY "Debtors can update own payment plans"
ON public.payment_plans
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.cases
    WHERE cases.id = payment_plans.case_id
    AND cases.debtor_id = auth.uid()
  )
);

CREATE POLICY "Debtors can delete own payment plans"
ON public.payment_plans
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.cases
    WHERE cases.id = payment_plans.case_id
    AND cases.debtor_id = auth.uid()
  )
);

-- Creditors can view (read-only) payment plans for cases in their organization
CREATE POLICY "Creditors can view org payment plans"
ON public.payment_plans
FOR SELECT
USING (
  has_role(auth.uid(), 'creditor'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.cases
    WHERE cases.id = payment_plans.case_id
    AND (
      cases.creditor_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.organization_members
        WHERE organization_members.organization_id = cases.organization_id
        AND organization_members.user_id = auth.uid()
      )
    )
  )
);

-- Staff can view all payment plans
CREATE POLICY "Staff can view all payment plans"
ON public.payment_plans
FOR SELECT
USING (
  has_role(auth.uid(), 'staff'::app_role)
);

-- Staff can manage all payment plans
CREATE POLICY "Staff can manage payment plans"
ON public.payment_plans
FOR ALL
USING (
  has_role(auth.uid(), 'staff'::app_role)
);

-- Admins can manage all payment plans
CREATE POLICY "Admins can manage payment plans"
ON public.payment_plans
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role)
);

-- =====================================================================
-- 2. CRON JOB SETUP
-- =====================================================================

-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- Enable pg_net extension for HTTP requests
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Add statement_url column to payouts table
ALTER TABLE public.payouts ADD COLUMN IF NOT EXISTS statement_url TEXT;

-- Create the cron job to run daily at 02:00 America/Detroit
SELECT cron.schedule(
  'daily-statements-0200',
  '0 2 * * *', -- 02:00 daily
  $$
  SELECT net.http_post(
    url := current_setting('app.supabase_url') || '/functions/v1/generate-statements',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.supabase_service_role_key')
    ),
    body := jsonb_build_object('time', now(), 'timezone', 'America/Detroit')
  ) as request_id;
  $$
);

-- =====================================================================
-- 3. DATABASE AUDIT TRIGGERS
-- =====================================================================

-- Create audit trigger function
CREATE OR REPLACE FUNCTION public.audit_row_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  old_values_json JSONB;
  new_values_json JSONB;
  changed_fields JSONB;
BEGIN
  -- Determine action type
  IF (TG_OP = 'INSERT') THEN
    new_values_json := to_jsonb(NEW);
    old_values_json := NULL;
    
    INSERT INTO public.audit_log (
      user_id,
      action,
      entity_type,
      entity_id,
      old_values,
      new_values,
      created_at
    ) VALUES (
      auth.uid(),
      'INSERT',
      TG_TABLE_NAME,
      (to_jsonb(NEW)->>'id')::UUID,
      NULL,
      new_values_json,
      NOW()
    );
    
    RETURN NEW;
    
  ELSIF (TG_OP = 'UPDATE') THEN
    -- Only log changed fields
    changed_fields := '{}'::JSONB;
    
    -- Compare old and new, only include changed columns
    SELECT jsonb_object_agg(key, value)
    INTO changed_fields
    FROM jsonb_each(to_jsonb(NEW))
    WHERE to_jsonb(NEW)->key IS DISTINCT FROM to_jsonb(OLD)->key;
    
    IF changed_fields IS NOT NULL AND changed_fields != '{}'::JSONB THEN
      -- Get corresponding old values for changed fields
      SELECT jsonb_object_agg(key, to_jsonb(OLD)->key)
      INTO old_values_json
      FROM jsonb_object_keys(changed_fields) AS key;
      
      INSERT INTO public.audit_log (
        user_id,
        action,
        entity_type,
        entity_id,
        old_values,
        new_values,
        created_at
      ) VALUES (
        auth.uid(),
        'UPDATE',
        TG_TABLE_NAME,
        (to_jsonb(NEW)->>'id')::UUID,
        old_values_json,
        changed_fields,
        NOW()
      );
    END IF;
    
    RETURN NEW;
    
  ELSIF (TG_OP = 'DELETE') THEN
    old_values_json := to_jsonb(OLD);
    
    INSERT INTO public.audit_log (
      user_id,
      action,
      entity_type,
      entity_id,
      old_values,
      new_values,
      created_at
    ) VALUES (
      auth.uid(),
      'DELETE',
      TG_TABLE_NAME,
      (to_jsonb(OLD)->>'id')::UUID,
      old_values_json,
      NULL,
      NOW()
    );
    
    RETURN OLD;
  END IF;
  
  RETURN NULL;
END;
$$;

-- Attach audit triggers to all critical tables
CREATE TRIGGER audit_cases_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_payments_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_payment_plans_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.payment_plans
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_balance_ledger_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.balance_ledger
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_documents_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_organizations_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_profiles_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_interest_rules_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.interest_rules
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_pricing_plans_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.pricing_plans
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_cost_catalog_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.cost_catalog
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_payouts_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.payouts
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_garnishments_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.garnishments
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_skip_traces_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.skip_traces
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_filing_jobs_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.filing_jobs
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

CREATE TRIGGER audit_organization_members_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();