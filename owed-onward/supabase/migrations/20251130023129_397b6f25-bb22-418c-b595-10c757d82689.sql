-- Fix Security Definer Views by setting security_invoker = true
-- This ensures RLS policies of the querying user are enforced

ALTER VIEW public.v_case_financials SET (security_invoker = true);
ALTER VIEW public.v_case_interest_calculation SET (security_invoker = true);
ALTER VIEW public.v_client_profitability SET (security_invoker = true);
ALTER VIEW public.v_cohort_by_client_type SET (security_invoker = true);
ALTER VIEW public.v_cohort_by_source SET (security_invoker = true);
ALTER VIEW public.v_conversion_funnel SET (security_invoker = true);
ALTER VIEW public.v_cost_by_vendor SET (security_invoker = true);
ALTER VIEW public.v_cta_ab_test_performance SET (security_invoker = true);
ALTER VIEW public.v_cta_performance SET (security_invoker = true);
ALTER VIEW public.v_enforcement_success SET (security_invoker = true);
ALTER VIEW public.v_leads_by_cta SET (security_invoker = true);
ALTER VIEW public.v_leads_by_page SET (security_invoker = true);
ALTER VIEW public.v_revenue_by_first_touch SET (security_invoker = true);
ALTER VIEW public.v_revenue_by_page_client SET (security_invoker = true);
ALTER VIEW public.v_sources_first_touch SET (security_invoker = true);
ALTER VIEW public.v_sources_last_touch SET (security_invoker = true);
ALTER VIEW public.v_time_to_first_payment SET (security_invoker = true);