-- Create system_settings table
CREATE TABLE IF NOT EXISTS public.system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID
);

-- Enable RLS on system_settings
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- RLS policies for system_settings
CREATE POLICY "Admins can manage system settings"
  ON public.system_settings
  FOR ALL
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Staff can view system settings"
  ON public.system_settings
  FOR SELECT
  USING (has_role(auth.uid(), 'staff') OR has_role(auth.uid(), 'admin'));

-- Insert default notarization method
INSERT INTO public.system_settings (setting_key, setting_value)
VALUES ('notarization_method', '"manual"'::jsonb)
ON CONFLICT (setting_key) DO NOTHING;

-- Update interest rules for 5 states
INSERT INTO public.interest_rules (state, jurisdiction, annual_rate, compounding, interest_on_costs_allowed, effective_start, is_active)
VALUES 
  ('MI', 'Michigan', 5.25, 'none', true, '2010-01-01', true),
  ('IN', 'Indiana', 6.00, 'none', true, '2010-01-01', true),
  ('IL', 'Illinois', 9.00, 'none', true, '2010-01-01', true),
  ('WI', 'Wisconsin', 12.00, 'none', true, '2010-01-01', true),
  ('MN', 'Minnesota', 10.00, 'none', true, '2010-01-01', true)
ON CONFLICT DO NOTHING;

-- Add state-specific filing fees to cost_catalog
INSERT INTO public.cost_catalog (name, default_amount_cents, recoverable, jurisdiction_overrides)
SELECT 'Judgment Filing Fee', 15000, true, '{"MI": 15000, "IN": 15700, "IL": 15800, "WI": 15000, "MN": 15500}'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM public.cost_catalog WHERE name = 'Judgment Filing Fee');

INSERT INTO public.cost_catalog (name, default_amount_cents, recoverable, jurisdiction_overrides)
SELECT 'Writ of Garnishment Fee', 2500, true, '{"MI": 2500, "IN": 2800, "IL": 3000, "WI": 2700, "MN": 2600}'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM public.cost_catalog WHERE name = 'Writ of Garnishment Fee');

INSERT INTO public.cost_catalog (name, default_amount_cents, recoverable, jurisdiction_overrides)
SELECT 'Sheriff Service Fee', 5000, true, '{"MI": 5000, "IN": 5500, "IL": 6000, "WI": 5500, "MN": 5200}'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM public.cost_catalog WHERE name = 'Sheriff Service Fee');