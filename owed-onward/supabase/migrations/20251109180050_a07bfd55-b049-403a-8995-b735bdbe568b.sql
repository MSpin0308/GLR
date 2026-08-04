-- Create CTA tracking table for A/B testing
CREATE TABLE IF NOT EXISTS public.cta_tracking (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cta_id TEXT NOT NULL,
  variant TEXT DEFAULT 'default',
  page_path TEXT NOT NULL,
  session_id TEXT,
  clicked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create CTA conversions table
CREATE TABLE IF NOT EXISTS public.cta_conversions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cta_id TEXT NOT NULL,
  session_id TEXT,
  conversion_type TEXT NOT NULL,
  conversion_value NUMERIC,
  converted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_cta_tracking_cta_id ON public.cta_tracking(cta_id);
CREATE INDEX IF NOT EXISTS idx_cta_tracking_variant ON public.cta_tracking(variant);
CREATE INDEX IF NOT EXISTS idx_cta_tracking_page_path ON public.cta_tracking(page_path);
CREATE INDEX IF NOT EXISTS idx_cta_tracking_session_id ON public.cta_tracking(session_id);
CREATE INDEX IF NOT EXISTS idx_cta_tracking_clicked_at ON public.cta_tracking(clicked_at);
CREATE INDEX IF NOT EXISTS idx_cta_conversions_cta_id ON public.cta_conversions(cta_id);
CREATE INDEX IF NOT EXISTS idx_cta_conversions_session_id ON public.cta_conversions(session_id);

-- RLS Policies
ALTER TABLE public.cta_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cta_conversions ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert CTA tracking (public tracking)
CREATE POLICY "Anyone can insert CTA tracking"
  ON public.cta_tracking
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can insert conversions"
  ON public.cta_conversions
  FOR INSERT
  WITH CHECK (true);

-- Only admin/staff can view tracking data
CREATE POLICY "Admin and staff can view CTA tracking"
  ON public.cta_tracking
  FOR SELECT
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'staff'::app_role)
  );

CREATE POLICY "Admin and staff can view conversions"
  ON public.cta_conversions
  FOR SELECT
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'staff'::app_role)
  );

-- Create view for CTA performance analysis
CREATE OR REPLACE VIEW public.v_cta_ab_test_performance AS
SELECT 
  cta_id,
  variant,
  COUNT(*) as clicks,
  COUNT(DISTINCT session_id) as unique_sessions,
  COUNT(DISTINCT DATE(clicked_at)) as days_active,
  MIN(clicked_at) as first_click,
  MAX(clicked_at) as last_click,
  (
    SELECT COUNT(*)
    FROM public.cta_conversions c
    WHERE c.cta_id = t.cta_id 
    AND c.session_id IN (
      SELECT DISTINCT session_id 
      FROM public.cta_tracking t2 
      WHERE t2.cta_id = t.cta_id 
      AND t2.variant = t.variant
    )
  ) as conversions,
  CASE 
    WHEN COUNT(*) > 0 THEN 
      ROUND(
        (
          SELECT COUNT(*)::numeric
          FROM public.cta_conversions c
          WHERE c.cta_id = t.cta_id 
          AND c.session_id IN (
            SELECT DISTINCT session_id 
            FROM public.cta_tracking t2 
            WHERE t2.cta_id = t.cta_id 
            AND t2.variant = t.variant
          )
        ) / COUNT(*) * 100, 
        2
      )
    ELSE 0 
  END as conversion_rate
FROM public.cta_tracking t
GROUP BY cta_id, variant
ORDER BY cta_id, variant;