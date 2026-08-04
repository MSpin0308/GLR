-- Phase 7: Reporting & Analytics Views (Fixed)

-- 7.1 Cost Analysis View
CREATE VIEW v_cost_by_vendor AS
SELECT
  vendor,
  COUNT(*) AS transaction_count,
  SUM(amount) AS total_spent,
  ROUND(AVG(amount), 2) AS avg_cost
FROM case_costs
GROUP BY vendor
ORDER BY total_spent DESC;

-- 7.2 Enforcement Success View
CREATE VIEW v_enforcement_success AS
SELECT
  ea.action_type,
  COUNT(*) AS total_actions,
  COUNT(DISTINCT CASE WHEN p.id IS NOT NULL THEN ea.id END) AS actions_with_collection,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN p.id IS NOT NULL THEN ea.id END) / NULLIF(COUNT(*), 0), 2) AS success_rate,
  ROUND(AVG(COALESCE(p.amount, 0)), 2) AS avg_collected,
  ROUND(AVG(CASE 
    WHEN p.created_at IS NOT NULL AND ea.filed_at IS NOT NULL 
    THEN EXTRACT(EPOCH FROM (p.created_at - ea.filed_at)) / 86400 
    ELSE NULL 
  END), 1) AS avg_days_to_collection
FROM enforcement_actions ea
LEFT JOIN payments p ON p.case_id = ea.case_id AND p.created_at > COALESCE(ea.filed_at, ea.created_at)
WHERE ea.status NOT IN ('draft', 'failed')
GROUP BY ea.action_type
ORDER BY success_rate DESC;

-- 7.3 Client Profitability View
CREATE VIEW v_client_profitability AS
SELECT
  o.id AS organization_id,
  o.name AS client_name,
  COUNT(DISTINCT c.id) AS total_cases,
  COALESCE(SUM(vf.total_collected), 0) AS total_collected,
  COALESCE(SUM(vf.net_to_jrs), 0) AS net_to_jrs,
  ROUND(AVG(CASE 
    WHEN first_payment.created_at IS NOT NULL AND c.created_at IS NOT NULL
    THEN EXTRACT(EPOCH FROM (first_payment.created_at - c.created_at)) / 86400
    ELSE NULL
  END), 1) AS avg_days_to_first_payment
FROM organizations o
LEFT JOIN cases c ON c.organization_id = o.id
LEFT JOIN v_case_financials vf ON vf.case_id = c.id
LEFT JOIN LATERAL (
  SELECT MIN(created_at) AS created_at 
  FROM payments 
  WHERE case_id = c.id
) first_payment ON true
GROUP BY o.id, o.name
HAVING COUNT(DISTINCT c.id) > 0
ORDER BY net_to_jrs DESC;