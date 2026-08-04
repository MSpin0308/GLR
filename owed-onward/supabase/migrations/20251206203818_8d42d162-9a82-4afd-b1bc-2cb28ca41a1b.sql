-- Add cost_catalog_id to debtor_research_log for unified cost tracking
ALTER TABLE public.debtor_research_log 
ADD COLUMN IF NOT EXISTS cost_catalog_id uuid REFERENCES public.cost_catalog(id);

-- Add county to case_costs for county-specific cost tracking
ALTER TABLE public.case_costs 
ADD COLUMN IF NOT EXISTS county text;

-- Create index for faster catalog lookups
CREATE INDEX IF NOT EXISTS idx_debtor_research_log_cost_catalog_id 
ON public.debtor_research_log(cost_catalog_id);

CREATE INDEX IF NOT EXISTS idx_case_costs_county 
ON public.case_costs(county);

-- Add comment for documentation
COMMENT ON COLUMN public.debtor_research_log.cost_catalog_id IS 'Links research cost to cost_catalog for unified cost tracking';
COMMENT ON COLUMN public.case_costs.county IS 'County where cost was incurred (for county-specific filing fees)';