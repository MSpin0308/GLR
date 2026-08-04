-- Phase 1: Auto-link research log to case costs via trigger
CREATE OR REPLACE FUNCTION public.auto_create_research_cost()
RETURNS TRIGGER AS $$
BEGIN
  -- Only create cost entry if billed_amount > 0
  IF NEW.billed_amount IS NOT NULL AND NEW.billed_amount > 0 THEN
    INSERT INTO public.case_costs (
      case_id,
      vendor,
      cost_type,
      description,
      amount,
      billable_to_client,
      billable_to_debtor,
      cost_recovery_type,
      billable_category
    ) VALUES (
      NEW.case_id,
      COALESCE(NEW.research_type, 'Research'),
      'Research',
      COALESCE(NEW.results_summary, 'Intelligence research - ' || NEW.research_type),
      NEW.billed_amount,
      NEW.billable_to = 'client',
      NEW.billable_to = 'debtor',
      CASE 
        WHEN NEW.billable_to = 'debtor' THEN 'recoverable'
        WHEN NEW.billable_to = 'client' THEN 'client_billable'
        ELSE 'non_recoverable'
      END,
      'research'::cost_category
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for auto research cost creation
DROP TRIGGER IF EXISTS trigger_auto_research_cost ON public.debtor_research_log;
CREATE TRIGGER trigger_auto_research_cost
  AFTER INSERT ON public.debtor_research_log
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_create_research_cost();

-- Phase 3: Create rolodex_service_fees table for storing sheriff/court fees
CREATE TABLE IF NOT EXISTS public.rolodex_service_fees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.rolodex_organizations(id) ON DELETE CASCADE,
  fee_type TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  effective_date DATE DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Enable RLS on rolodex_service_fees
ALTER TABLE public.rolodex_service_fees ENABLE ROW LEVEL SECURITY;

-- RLS policies for rolodex_service_fees
CREATE POLICY "Admin can manage service fees" ON public.rolodex_service_fees
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view and manage service fees" ON public.rolodex_service_fees
  FOR ALL USING (has_role(auth.uid(), 'staff'::app_role));

-- Phase 7: Add unique constraint on cost_catalog.name for upsert support
ALTER TABLE public.cost_catalog ADD CONSTRAINT cost_catalog_name_unique UNIQUE (name);

-- Add comment for jurisdiction_overrides format
COMMENT ON COLUMN public.cost_catalog.jurisdiction_overrides IS 
'State and county-level fee overrides. Format: { "MI": { "default": 2500, "Wayne County": 3500 }, "IL": { "default": 3000 } }';

-- Add more cost types to the catalog for research and enforcement
INSERT INTO public.cost_catalog (name, default_amount_cents, recoverable, jurisdiction_overrides)
VALUES 
  ('OSINT Employment Search', 0, false, '{}'),
  ('OSINT Address Search', 0, false, '{}'),
  ('OSINT Social Search', 0, false, '{}'),
  ('TLO Lookup', 500, true, '{}'),
  ('Work Number Lookup', 1500, true, '{}'),
  ('Skip Trace Basic', 2000, true, '{}'),
  ('Skip Trace Premium', 5000, true, '{}'),
  ('Document Generation', 0, false, '{}'),
  ('Wage Garnishment Filing', 5000, true, '{"MI": {"default": 4500}, "IN": {"default": 5500}, "IL": {"default": 6000}}'),
  ('Bank Levy Filing', 5000, true, '{"MI": {"default": 4500}, "IN": {"default": 5500}, "IL": {"default": 6000}}'),
  ('Property Lien Recording', 3000, true, '{"MI": {"default": 3000}, "IN": {"default": 3500}}'),
  ('Sheriff Service Fee', 7500, true, '{"MI": {"default": 7500, "Wayne County": 8500, "Oakland County": 7500}, "IN": {"default": 8000}}'),
  ('Court/Sheriff Lookup', 0, false, '{}')
ON CONFLICT (name) DO UPDATE SET
  jurisdiction_overrides = EXCLUDED.jurisdiction_overrides,
  updated_at = now();

-- Create indexes for faster fee lookups
CREATE INDEX IF NOT EXISTS idx_rolodex_service_fees_org ON public.rolodex_service_fees(organization_id);
CREATE INDEX IF NOT EXISTS idx_rolodex_service_fees_type ON public.rolodex_service_fees(fee_type);

-- Add trigger for updating updated_at
DROP TRIGGER IF EXISTS update_rolodex_service_fees_updated_at ON public.rolodex_service_fees;
CREATE TRIGGER update_rolodex_service_fees_updated_at
  BEFORE UPDATE ON public.rolodex_service_fees
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();