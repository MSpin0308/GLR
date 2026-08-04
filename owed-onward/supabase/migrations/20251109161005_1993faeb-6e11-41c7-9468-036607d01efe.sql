-- Create tracking_events table for funnel analytics
CREATE TABLE IF NOT EXISTS public.tracking_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  event_type TEXT NOT NULL, -- 'cta_click', 'form_view', 'form_submit'
  event_data JSONB DEFAULT '{}'::jsonb,
  page_path TEXT,
  cta_id TEXT,
  client_type TEXT,
  page_type TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for funnel queries
CREATE INDEX idx_tracking_events_session ON public.tracking_events(session_id);
CREATE INDEX idx_tracking_events_type ON public.tracking_events(event_type);
CREATE INDEX idx_tracking_events_created ON public.tracking_events(created_at);

-- Enable RLS
ALTER TABLE public.tracking_events ENABLE ROW LEVEL SECURITY;

-- Admin and staff can view all events
CREATE POLICY "Admin and staff can view tracking events"
  ON public.tracking_events
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'staff')
    )
  );

-- Anyone can insert events (anonymous tracking)
CREATE POLICY "Anyone can insert tracking events"
  ON public.tracking_events
  FOR INSERT
  WITH CHECK (true);

-- Create conversion funnel view with drop-off rates
CREATE OR REPLACE VIEW v_conversion_funnel AS
WITH funnel_steps AS (
  SELECT
    COUNT(DISTINCT CASE WHEN te.event_type = 'cta_click' THEN te.session_id END) as cta_clicks,
    COUNT(DISTINCT CASE WHEN te.event_type = 'form_view' THEN te.session_id END) as form_views,
    COUNT(DISTINCT l.session_id) as form_submits,
    COUNT(DISTINCT CASE WHEN l.status IN ('qualified', 'accepted', 'converted') THEN l.session_id END) as qualified,
    COUNT(DISTINCT CASE WHEN l.amount_collected > 0 THEN l.session_id END) as collected
  FROM tracking_events te
  LEFT JOIN leads l ON l.session_id = te.session_id
)
SELECT
  cta_clicks,
  form_views,
  form_submits,
  qualified,
  collected,
  CASE WHEN cta_clicks > 0 THEN ROUND((form_views::numeric / cta_clicks * 100), 2) ELSE 0 END as cta_to_view_rate,
  CASE WHEN form_views > 0 THEN ROUND((form_submits::numeric / form_views * 100), 2) ELSE 0 END as view_to_submit_rate,
  CASE WHEN form_submits > 0 THEN ROUND((qualified::numeric / form_submits * 100), 2) ELSE 0 END as submit_to_qualified_rate,
  CASE WHEN qualified > 0 THEN ROUND((collected::numeric / qualified * 100), 2) ELSE 0 END as qualified_to_collected_rate,
  CASE WHEN cta_clicks > 0 THEN ROUND((collected::numeric / cta_clicks * 100), 2) ELSE 0 END as overall_conversion_rate
FROM funnel_steps;