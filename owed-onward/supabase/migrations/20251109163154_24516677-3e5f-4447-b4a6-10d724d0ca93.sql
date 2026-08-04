-- Create collections table for revenue tracking
CREATE TABLE IF NOT EXISTS public.collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  case_id UUID REFERENCES public.cases(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_type TEXT,
  amount_collected NUMERIC(10,2) NOT NULL DEFAULT 0,
  collection_date DATE NOT NULL DEFAULT CURRENT_DATE,
  net_to_client NUMERIC(10,2),
  net_to_jrs NUMERIC(10,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;

-- RLS Policies for collections
CREATE POLICY "Admin and staff can view collections"
  ON public.collections FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'staff')
    )
  );

CREATE POLICY "Admin and staff can manage collections"
  ON public.collections FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'staff')
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_collections_lead_id ON public.collections(lead_id);
CREATE INDEX IF NOT EXISTS idx_collections_case_id ON public.collections(case_id);
CREATE INDEX IF NOT EXISTS idx_collections_collection_date ON public.collections(collection_date);

-- View: Leads by Page
CREATE OR REPLACE VIEW public.v_leads_by_page AS
SELECT 
  COALESCE(page_path, 'Direct') AS page,
  COUNT(*) AS lead_count,
  COUNT(CASE WHEN status IN ('qualified', 'converted') THEN 1 END) AS qualified_count,
  ROUND(COUNT(CASE WHEN status IN ('qualified', 'converted') THEN 1 END)::NUMERIC / NULLIF(COUNT(*), 0) * 100, 1) AS conversion_rate
FROM public.leads
GROUP BY page_path
ORDER BY lead_count DESC;

-- View: Leads by CTA
CREATE OR REPLACE VIEW public.v_leads_by_cta AS
SELECT 
  COALESCE(cta_id, 'Unknown') AS cta,
  COUNT(*) AS lead_count,
  COUNT(CASE WHEN status IN ('qualified', 'converted') THEN 1 END) AS qualified_count,
  ROUND(COUNT(CASE WHEN status IN ('qualified', 'converted') THEN 1 END)::NUMERIC / NULLIF(COUNT(*), 0) * 100, 1) AS conversion_rate
FROM public.leads
GROUP BY cta_id
ORDER BY lead_count DESC;

-- View: First Touch Sources
CREATE OR REPLACE VIEW public.v_sources_first_touch AS
SELECT 
  COALESCE(ft_source, 'Direct') AS source,
  COALESCE(ft_medium, 'None') AS medium,
  COUNT(*) AS lead_count,
  COUNT(CASE WHEN status IN ('qualified', 'converted') THEN 1 END) AS qualified_count
FROM public.leads
GROUP BY ft_source, ft_medium
ORDER BY lead_count DESC;

-- View: Last Touch Sources
CREATE OR REPLACE VIEW public.v_sources_last_touch AS
SELECT 
  COALESCE(lt_source, 'Direct') AS source,
  COALESCE(lt_medium, 'None') AS medium,
  COUNT(*) AS lead_count,
  COUNT(CASE WHEN status IN ('qualified', 'converted') THEN 1 END) AS qualified_count
FROM public.leads
GROUP BY lt_source, lt_medium
ORDER BY lead_count DESC;

-- View: Revenue by First Touch
CREATE OR REPLACE VIEW public.v_revenue_by_first_touch AS
SELECT 
  COALESCE(l.ft_source, 'Direct') AS source,
  COALESCE(l.ft_medium, 'None') AS medium,
  COUNT(DISTINCT l.id) AS lead_count,
  COALESCE(SUM(c.amount_collected), 0) AS total_collected,
  COALESCE(SUM(c.net_to_client), 0) AS total_net_to_client,
  COALESCE(SUM(c.net_to_jrs), 0) AS total_net_to_jrs
FROM public.leads l
LEFT JOIN public.collections c ON c.lead_id = l.id
GROUP BY l.ft_source, l.ft_medium
ORDER BY total_collected DESC;

-- View: Revenue by Page and Client Type
CREATE OR REPLACE VIEW public.v_revenue_by_page_client AS
SELECT 
  COALESCE(l.page_path, 'Direct') AS page,
  COALESCE(l.client_type, 'Unknown') AS client_type,
  COUNT(DISTINCT l.id) AS lead_count,
  COALESCE(SUM(c.amount_collected), 0) AS total_collected,
  COALESCE(SUM(c.net_to_client), 0) AS total_net_to_client
FROM public.leads l
LEFT JOIN public.collections c ON c.lead_id = l.id
GROUP BY l.page_path, l.client_type
ORDER BY total_collected DESC;

-- View: Time to First Payment
CREATE OR REPLACE VIEW public.v_time_to_first_payment AS
SELECT 
  COALESCE(l.client_type, 'Unknown') AS client_type,
  PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY (c.collection_date - l.created_at::DATE)) AS median_days_to_payment,
  COUNT(*) AS payment_count
FROM public.leads l
INNER JOIN public.collections c ON c.lead_id = l.id
GROUP BY l.client_type;