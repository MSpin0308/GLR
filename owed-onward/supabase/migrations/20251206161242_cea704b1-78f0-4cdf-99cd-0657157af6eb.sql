
-- Fix security definer view by setting security_invoker = true
ALTER VIEW public.debtor_latest_snapshot SET (security_invoker = true);
