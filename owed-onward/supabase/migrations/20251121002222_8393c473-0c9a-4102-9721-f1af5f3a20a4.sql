-- Create settlement_offers table for tracking negotiation and settlement offers
CREATE TABLE IF NOT EXISTS public.settlement_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  offer_amount NUMERIC(12,2) NOT NULL,
  original_balance NUMERIC(12,2) NOT NULL,
  percentage_of_balance NUMERIC(5,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired', 'withdrawn')),
  notes TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  accepted_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES public.profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add indexes for performance
CREATE INDEX idx_settlement_offers_case_id ON public.settlement_offers(case_id);
CREATE INDEX idx_settlement_offers_status ON public.settlement_offers(status);
CREATE INDEX idx_settlement_offers_expires_at ON public.settlement_offers(expires_at);

-- Enable RLS
ALTER TABLE public.settlement_offers ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Admins can see all settlement offers
CREATE POLICY "Admins can view all settlement offers"
  ON public.settlement_offers
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.organization_members
      WHERE organization_members.user_id = auth.uid()
      AND organization_members.role IN ('owner', 'admin')
    )
  );

-- Clients can see settlement offers for their cases
CREATE POLICY "Clients can view their case settlement offers"
  ON public.settlement_offers
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.cases
      WHERE cases.id = settlement_offers.case_id
      AND cases.creditor_id = auth.uid()
    )
  );

-- Only admins can create settlement offers
CREATE POLICY "Admins can create settlement offers"
  ON public.settlement_offers
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.organization_members
      WHERE organization_members.user_id = auth.uid()
      AND organization_members.role IN ('owner', 'admin')
    )
  );

-- Admins can update settlement offers
CREATE POLICY "Admins can update settlement offers"
  ON public.settlement_offers
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.organization_members
      WHERE organization_members.user_id = auth.uid()
      AND organization_members.role IN ('owner', 'admin')
    )
  );

-- Create trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_settlement_offers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER settlement_offers_updated_at
  BEFORE UPDATE ON public.settlement_offers
  FOR EACH ROW
  EXECUTE FUNCTION update_settlement_offers_updated_at();

-- Create function to auto-expire old offers (can be called via cron)
CREATE OR REPLACE FUNCTION expire_old_settlement_offers()
RETURNS void AS $$
BEGIN
  UPDATE public.settlement_offers
  SET status = 'expired'
  WHERE status = 'pending'
  AND expires_at < now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;