-- Seed default pricing plans (tier_min must be >= 1)
INSERT INTO public.pricing_plans (name, tier_min, tier_max, share_percent, effective_date, is_active)
VALUES 
  ('Base50', 1, 99, 50.00, '2024-01-01', true),
  ('Volume40', 100, 499, 40.00, '2024-01-01', true),
  ('Enterprise30', 500, NULL, 30.00, '2024-01-01', true)
ON CONFLICT DO NOTHING;