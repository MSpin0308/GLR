-- Enable RLS on password_breach_cache (accessed only via service role, so deny all direct access)
ALTER TABLE public.password_breach_cache ENABLE ROW LEVEL SECURITY;

-- No policies needed - table is accessed only by edge functions using service role key
-- Adding an explicit deny-all policy for safety
CREATE POLICY "No direct access to breach cache" 
ON public.password_breach_cache 
FOR ALL 
USING (false);