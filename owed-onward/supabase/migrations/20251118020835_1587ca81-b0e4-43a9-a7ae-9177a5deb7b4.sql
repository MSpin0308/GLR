-- Phase 2: Create client_distributions table and update payment tracking

CREATE TABLE IF NOT EXISTS public.client_distributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id UUID REFERENCES public.cases(id) ON DELETE SET NULL,
  payment_ids UUID[] NOT NULL DEFAULT '{}',
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  distribution_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('quickbooks_ach', 'wire_transfer', 'check', 'other')),
  reference_number TEXT,
  notes TEXT,
  distributed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_client_distributions_org_id ON public.client_distributions(organization_id);
CREATE INDEX idx_client_distributions_date ON public.client_distributions(distribution_date DESC);
CREATE INDEX idx_client_distributions_case_id ON public.client_distributions(case_id);

ALTER TABLE public.client_distributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and staff can view all distributions" ON public.client_distributions FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'staff')));

CREATE POLICY "Admin and staff can create distributions" ON public.client_distributions FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'staff')));

CREATE POLICY "Clients can view their own distributions" ON public.client_distributions FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = client_distributions.organization_id AND user_id = auth.uid()));

ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS nonrecoverable_costs_recovered NUMERIC(12,2) DEFAULT 0 NOT NULL;

ALTER TABLE public.payments
ADD COLUMN IF NOT EXISTS distributed_to_client BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS distribution_id UUID REFERENCES public.client_distributions(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_payments_distributed ON public.payments(distributed_to_client, hold_status);

CREATE TRIGGER update_client_distributions_updated_at BEFORE UPDATE ON public.client_distributions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();