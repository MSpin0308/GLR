-- Replace single AI cost with tiered estimates based on typical usage
-- Pricing based on Google Gemini 2.5 Flash: $0.15/1M input, $0.60/1M output

-- First, delete the generic AI call entry
DELETE FROM cost_catalog WHERE name = 'Lovable AI Call';

-- Add tiered AI cost items based on function complexity

-- Tier 1: Simple AI calls (alias generation, simple classification)
-- ~200 input + ~100 output tokens ≈ $0.0001 (essentially 0 cents)
INSERT INTO cost_catalog (name, category, cost_type, our_cost_cents, bill_to_client_cents, bill_to_debtor_cents, markup_type, markup_value, default_amount_cents)
VALUES ('AI - Simple Classification', 'api_services', 'internal_only', 0, 0, 0, 'none', 0, 0);

-- Tier 2: Medium AI calls (candidate scoring, field extraction)
-- ~800 input + ~400 output tokens ≈ $0.0004 (essentially 0 cents)
INSERT INTO cost_catalog (name, category, cost_type, our_cost_cents, bill_to_client_cents, bill_to_debtor_cents, markup_type, markup_value, default_amount_cents)
VALUES ('AI - Candidate Scoring', 'api_services', 'internal_only', 0, 0, 0, 'none', 0, 0);

-- Tier 3: Complex AI calls (full intelligence analysis, predictions)
-- ~3000 input + ~1500 output tokens ≈ $0.0014 (essentially 0 cents)
INSERT INTO cost_catalog (name, category, cost_type, our_cost_cents, bill_to_client_cents, bill_to_debtor_cents, markup_type, markup_value, default_amount_cents)
VALUES ('AI - Intelligence Analysis', 'api_services', 'internal_only', 0, 0, 0, 'none', 0, 0);

-- Tier 4: Heavy AI calls (full debtor report generation, multi-candidate analysis)
-- ~8000 input + ~3000 output tokens ≈ $0.003 (round to 0 cents)
INSERT INTO cost_catalog (name, category, cost_type, our_cost_cents, bill_to_client_cents, bill_to_debtor_cents, markup_type, markup_value, default_amount_cents)
VALUES ('AI - Report Generation', 'api_services', 'internal_only', 0, 0, 0, 'none', 0, 0);

-- Tier 5: Photo/Image analysis (uses vision capabilities, more expensive)
-- Vision calls typically 2-3x more expensive ≈ $0.005 (1 cent rounded up)
INSERT INTO cost_catalog (name, category, cost_type, our_cost_cents, bill_to_client_cents, bill_to_debtor_cents, markup_type, markup_value, default_amount_cents)
VALUES ('AI - Photo Analysis', 'api_services', 'internal_only', 1, 0, 0, 'none', 0, 1);