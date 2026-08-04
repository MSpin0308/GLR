-- Create alert configurations table
CREATE TABLE IF NOT EXISTS public.alert_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_name TEXT NOT NULL,
  metric_type TEXT NOT NULL, -- 'cta_to_view', 'view_to_submit', 'submit_to_qualified', etc.
  threshold_value NUMERIC NOT NULL,
  threshold_operator TEXT NOT NULL DEFAULT 'less_than', -- 'less_than', 'greater_than'
  is_active BOOLEAN DEFAULT true,
  notification_channels JSONB DEFAULT '["email"]'::jsonb,
  recipient_emails TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create alert history table
CREATE TABLE IF NOT EXISTS public.alert_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_config_id UUID REFERENCES public.alert_configs(id) ON DELETE CASCADE,
  metric_value NUMERIC NOT NULL,
  threshold_value NUMERIC NOT NULL,
  alert_message TEXT NOT NULL,
  triggered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS
ALTER TABLE public.alert_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alert_history ENABLE ROW LEVEL SECURITY;

-- Admin can manage alerts
CREATE POLICY "Admin can manage alert configs"
  ON public.alert_configs FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view alert configs"
  ON public.alert_configs FOR SELECT
  USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin can view alert history"
  ON public.alert_history FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));

-- Indexes
CREATE INDEX idx_alert_history_triggered ON public.alert_history(triggered_at DESC);
CREATE INDEX idx_alert_configs_active ON public.alert_configs(is_active) WHERE is_active = true;

-- Insert default alert configurations
INSERT INTO public.alert_configs (alert_name, metric_type, threshold_value, threshold_operator, recipient_emails) VALUES
  ('Low Form View Rate', 'cta_to_view', 30, 'less_than', ARRAY['admin@example.com']),
  ('Low Form Submit Rate', 'view_to_submit', 25, 'less_than', ARRAY['admin@example.com']),
  ('Low Qualification Rate', 'submit_to_qualified', 40, 'less_than', ARRAY['admin@example.com']);

-- Create cohort analysis view by client type
CREATE OR REPLACE VIEW v_cohort_by_client_type AS
SELECT
  COALESCE(l.client_type, 'unknown') as client_type,
  COUNT(DISTINCT CASE WHEN te.event_type = 'cta_click' THEN te.session_id END) as cta_clicks,
  COUNT(DISTINCT CASE WHEN te.event_type = 'form_view' THEN te.session_id END) as form_views,
  COUNT(DISTINCT l.session_id) as form_submits,
  COUNT(DISTINCT CASE WHEN l.status IN ('qualified', 'accepted', 'converted') THEN l.session_id END) as qualified,
  COUNT(DISTINCT CASE WHEN l.amount_collected > 0 THEN l.session_id END) as collected,
  COALESCE(SUM(l.amount_collected), 0) as total_collected,
  CASE WHEN COUNT(DISTINCT CASE WHEN te.event_type = 'cta_click' THEN te.session_id END) > 0 
    THEN ROUND((COUNT(DISTINCT CASE WHEN te.event_type = 'form_view' THEN te.session_id END)::numeric / 
                COUNT(DISTINCT CASE WHEN te.event_type = 'cta_click' THEN te.session_id END) * 100), 2) 
    ELSE 0 END as cta_to_view_rate,
  CASE WHEN COUNT(DISTINCT CASE WHEN te.event_type = 'form_view' THEN te.session_id END) > 0 
    THEN ROUND((COUNT(DISTINCT l.session_id)::numeric / 
                COUNT(DISTINCT CASE WHEN te.event_type = 'form_view' THEN te.session_id END) * 100), 2) 
    ELSE 0 END as view_to_submit_rate,
  CASE WHEN COUNT(DISTINCT l.session_id) > 0 
    THEN ROUND((COUNT(DISTINCT CASE WHEN l.status IN ('qualified', 'accepted', 'converted') THEN l.session_id END)::numeric / 
                COUNT(DISTINCT l.session_id) * 100), 2) 
    ELSE 0 END as submit_to_qualified_rate
FROM tracking_events te
LEFT JOIN leads l ON l.session_id = te.session_id
GROUP BY COALESCE(l.client_type, 'unknown')
ORDER BY cta_clicks DESC;

-- Create cohort analysis view by traffic source
CREATE OR REPLACE VIEW v_cohort_by_source AS
SELECT
  COALESCE(NULLIF(l.ft_source, ''), '(direct)') as source,
  COALESCE(NULLIF(l.ft_medium, ''), '(none)') as medium,
  COUNT(DISTINCT CASE WHEN te.event_type = 'cta_click' THEN te.session_id END) as cta_clicks,
  COUNT(DISTINCT CASE WHEN te.event_type = 'form_view' THEN te.session_id END) as form_views,
  COUNT(DISTINCT l.session_id) as form_submits,
  COUNT(DISTINCT CASE WHEN l.status IN ('qualified', 'accepted', 'converted') THEN l.session_id END) as qualified,
  COUNT(DISTINCT CASE WHEN l.amount_collected > 0 THEN l.session_id END) as collected,
  COALESCE(SUM(l.amount_collected), 0) as total_collected,
  CASE WHEN COUNT(DISTINCT CASE WHEN te.event_type = 'cta_click' THEN te.session_id END) > 0 
    THEN ROUND((COUNT(DISTINCT CASE WHEN te.event_type = 'form_view' THEN te.session_id END)::numeric / 
                COUNT(DISTINCT CASE WHEN te.event_type = 'cta_click' THEN te.session_id END) * 100), 2) 
    ELSE 0 END as cta_to_view_rate,
  CASE WHEN COUNT(DISTINCT CASE WHEN te.event_type = 'form_view' THEN te.session_id END) > 0 
    THEN ROUND((COUNT(DISTINCT l.session_id)::numeric / 
                COUNT(DISTINCT CASE WHEN te.event_type = 'form_view' THEN te.session_id END) * 100), 2) 
    ELSE 0 END as view_to_submit_rate,
  CASE WHEN COUNT(DISTINCT l.session_id) > 0 
    THEN ROUND((COUNT(DISTINCT CASE WHEN l.status IN ('qualified', 'accepted', 'converted') THEN l.session_id END)::numeric / 
                COUNT(DISTINCT l.session_id) * 100), 2) 
    ELSE 0 END as submit_to_qualified_rate
FROM tracking_events te
LEFT JOIN leads l ON l.session_id = te.session_id
GROUP BY COALESCE(NULLIF(l.ft_source, ''), '(direct)'), COALESCE(NULLIF(l.ft_medium, ''), '(none)')
ORDER BY cta_clicks DESC;

-- Create CTA performance analysis view
CREATE OR REPLACE VIEW v_cta_performance AS
SELECT
  te.cta_id,
  te.page_path,
  COALESCE(te.client_type, 'unknown') as client_type,
  COUNT(DISTINCT te.session_id) as clicks,
  COUNT(DISTINCT CASE WHEN te2.event_type = 'form_view' THEN te2.session_id END) as form_views,
  COUNT(DISTINCT l.session_id) as form_submits,
  COUNT(DISTINCT CASE WHEN l.status IN ('qualified', 'accepted', 'converted') THEN l.session_id END) as qualified,
  COUNT(DISTINCT CASE WHEN l.amount_collected > 0 THEN l.session_id END) as collected,
  COALESCE(SUM(l.amount_collected), 0) as total_revenue,
  CASE WHEN COUNT(DISTINCT te.session_id) > 0 
    THEN ROUND((COUNT(DISTINCT CASE WHEN te2.event_type = 'form_view' THEN te2.session_id END)::numeric / 
                COUNT(DISTINCT te.session_id) * 100), 2) 
    ELSE 0 END as click_to_view_rate,
  CASE WHEN COUNT(DISTINCT te.session_id) > 0 
    THEN ROUND((COUNT(DISTINCT l.session_id)::numeric / 
                COUNT(DISTINCT te.session_id) * 100), 2) 
    ELSE 0 END as click_to_submit_rate,
  CASE WHEN COUNT(DISTINCT te.session_id) > 0 
    THEN ROUND((COUNT(DISTINCT CASE WHEN l.status IN ('qualified', 'accepted', 'converted') THEN l.session_id END)::numeric / 
                COUNT(DISTINCT te.session_id) * 100), 2) 
    ELSE 0 END as click_to_qualified_rate,
  CASE WHEN COUNT(DISTINCT te.session_id) > 0 
    THEN ROUND((COALESCE(SUM(l.amount_collected), 0)::numeric / 
                COUNT(DISTINCT te.session_id)), 2) 
    ELSE 0 END as revenue_per_click
FROM tracking_events te
LEFT JOIN tracking_events te2 ON te2.session_id = te.session_id AND te2.event_type = 'form_view'
LEFT JOIN leads l ON l.session_id = te.session_id
WHERE te.event_type = 'cta_click' AND te.cta_id IS NOT NULL
GROUP BY te.cta_id, te.page_path, COALESCE(te.client_type, 'unknown')
ORDER BY clicks DESC;