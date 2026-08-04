-- ============================================
-- PHASE 1: DATABASE FOUNDATION
-- Create tables for cost tracking, activity logging, and enforcement details
-- ============================================

-- 1. Create case_costs table
CREATE TABLE IF NOT EXISTS public.case_costs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  vendor TEXT NOT NULL,
  cost_type TEXT NOT NULL CHECK (cost_type IN ('SkipTrace', 'CourtFiling', 'Service', 'Sheriff', 'Mail', 'Notary', 'Other')),
  description TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  billable_to_client BOOLEAN NOT NULL DEFAULT true,
  reimbursable_from_collection BOOLEAN NOT NULL DEFAULT true,
  receipt_document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  incurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_case_costs_case_id ON public.case_costs(case_id);
CREATE INDEX idx_case_costs_incurred_at ON public.case_costs(incurred_at);
CREATE INDEX idx_case_costs_vendor ON public.case_costs(vendor);

-- RLS for case_costs
ALTER TABLE public.case_costs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can manage case costs"
  ON public.case_costs FOR ALL
  USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "View costs by case access"
  ON public.case_costs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.cases
      WHERE cases.id = case_costs.case_id
        AND (
          cases.creditor_id = auth.uid()
          OR has_role(auth.uid(), 'staff'::app_role)
          OR has_role(auth.uid(), 'admin'::app_role)
        )
    )
  );

-- 2. Create case_activities table
CREATE TABLE IF NOT EXISTS public.case_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  description TEXT NOT NULL,
  outcome TEXT,
  related_cost_id UUID REFERENCES public.case_costs(id) ON DELETE SET NULL,
  related_document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  related_enforcement_id UUID REFERENCES public.enforcement_actions(id) ON DELETE SET NULL,
  performed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  internal_only BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_case_activities_case_id ON public.case_activities(case_id);
CREATE INDEX idx_case_activities_performed_at ON public.case_activities(performed_at);
CREATE INDEX idx_case_activities_type ON public.case_activities(activity_type);

-- RLS for case_activities
ALTER TABLE public.case_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can manage activities"
  ON public.case_activities FOR ALL
  USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "View activities by case access"
  ON public.case_activities FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.cases
      WHERE cases.id = case_activities.case_id
        AND (
          cases.creditor_id = auth.uid()
          OR has_role(auth.uid(), 'staff'::app_role)
          OR has_role(auth.uid(), 'admin'::app_role)
        )
    )
    AND (internal_only = false OR has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role))
  );

-- 3. Create bank_levies table
CREATE TABLE IF NOT EXISTS public.bank_levies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enforcement_action_id UUID NOT NULL REFERENCES public.enforcement_actions(id) ON DELETE CASCADE,
  bank_name TEXT NOT NULL,
  bank_address TEXT,
  account_number_last4 TEXT,
  levy_amount NUMERIC(10,2) NOT NULL CHECK (levy_amount > 0),
  served_date DATE,
  hold_date DATE,
  response_due_date DATE,
  amount_seized NUMERIC(10,2),
  bank_response_received BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bank_levies_enforcement_id ON public.bank_levies(enforcement_action_id);

-- RLS for bank_levies
ALTER TABLE public.bank_levies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can manage bank levies"
  ON public.bank_levies FOR ALL
  USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "View bank levies by case access"
  ON public.bank_levies FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.enforcement_actions ea
      JOIN public.cases c ON c.id = ea.case_id
      WHERE ea.id = bank_levies.enforcement_action_id
        AND (
          c.creditor_id = auth.uid()
          OR has_role(auth.uid(), 'staff'::app_role)
          OR has_role(auth.uid(), 'admin'::app_role)
        )
    )
  );

-- 4. Create property_liens table
CREATE TABLE IF NOT EXISTS public.property_liens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enforcement_action_id UUID NOT NULL REFERENCES public.enforcement_actions(id) ON DELETE CASCADE,
  property_address TEXT NOT NULL,
  property_type TEXT CHECK (property_type IN ('Residential', 'Commercial', 'Land', 'Other')),
  recording_number TEXT,
  county TEXT NOT NULL,
  recorded_date DATE,
  lien_amount NUMERIC(10,2) NOT NULL CHECK (lien_amount > 0),
  renewal_due_date DATE,
  released_date DATE,
  release_document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_property_liens_enforcement_id ON public.property_liens(enforcement_action_id);
CREATE INDEX idx_property_liens_renewal_due ON public.property_liens(renewal_due_date) WHERE released_date IS NULL;

-- RLS for property_liens
ALTER TABLE public.property_liens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can manage property liens"
  ON public.property_liens FOR ALL
  USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "View property liens by case access"
  ON public.property_liens FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.enforcement_actions ea
      JOIN public.cases c ON c.id = ea.case_id
      WHERE ea.id = property_liens.enforcement_action_id
        AND (
          c.creditor_id = auth.uid()
          OR has_role(auth.uid(), 'staff'::app_role)
          OR has_role(auth.uid(), 'admin'::app_role)
        )
    )
  );

-- 5. Create workflow_steps table
CREATE TABLE IF NOT EXISTS public.workflow_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  step_name TEXT NOT NULL,
  step_description TEXT NOT NULL,
  trigger_condition TEXT NOT NULL,
  required_role TEXT,
  action_type TEXT,
  template_id UUID REFERENCES public.document_templates(id) ON DELETE SET NULL,
  next_status TEXT,
  display_order INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_workflow_steps_order ON public.workflow_steps(display_order) WHERE is_active = true;

-- RLS for workflow_steps
ALTER TABLE public.workflow_steps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage workflow steps"
  ON public.workflow_steps FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view workflow steps"
  ON public.workflow_steps FOR SELECT
  USING (is_active = true AND (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role)));

-- 6. Seed workflow_steps with training manual steps
INSERT INTO public.workflow_steps (step_name, step_description, trigger_condition, required_role, action_type, display_order) VALUES
('Review Case Submission', 'Review incoming case for completeness and eligibility. Check judgment validity, documentation, and statutory compliance.', 'status = ''pending_review''', 'staff', 'review', 1),
('Generate Assignment Contract', 'Generate Purchase of Judgment Agreement using approved template. Ensure all case details and terms are accurate.', 'status = ''pending_review'' AND screening_notes IS NOT NULL', 'staff', 'generate_document', 2),
('Send Contract for Signature', 'Send contract to creditor via DocuSign or secure portal. Track signature status.', 'status = ''contract_pending''', 'staff', 'send_contract', 3),
('Activate Case', 'Once contract is signed, activate case and assign to enforcement staff. Update status to active.', 'status = ''contract_signed''', 'staff', 'activate_case', 4),
('Initial Debtor Research', 'Conduct comprehensive skip trace using TLOxp, LexisNexis, or TransUnion. Verify current address, employment, assets. Record all costs.', 'status = ''active'' AND NOT EXISTS (SELECT 1 FROM debtor_assets WHERE case_id = cases.id)', 'staff', 'skip_trace', 5),
('Asset Verification', 'Verify discovered assets: call employer HR, check bank account activity, confirm property ownership via county records.', 'status = ''active'' AND EXISTS (SELECT 1 FROM debtor_assets WHERE case_id = cases.id AND verified = false)', 'staff', 'verify_assets', 6),
('Select Enforcement Method', 'Based on discovered assets, determine optimal enforcement: Wage Garnishment (if employed), Bank Levy (if account found), Property Lien (if real estate), Debtor Exam (if no assets).', 'status = ''active'' AND EXISTS (SELECT 1 FROM debtor_assets WHERE case_id = cases.id AND verified = true)', 'staff', 'select_enforcement', 7),
('Generate Court Documents', 'Generate appropriate pleadings: MC-12 for wage garnishment, Writ of Execution for bank levy, Abstract of Judgment for lien. Include all costs and interest.', 'status = ''active'' AND EXISTS (SELECT 1 FROM debtor_assets WHERE verified = true)', 'staff', 'generate_documents', 8),
('File with Court', 'File documents with appropriate court. Pay filing fees (typically $20-50). Obtain file-stamped copies. Record all costs.', 'status = ''active''', 'staff', 'file_court', 9),
('Serve Documents', 'Serve documents per state requirements: certified mail for debtors, sheriff service for third parties. Track service dates and costs.', 'enforcement_status = ''filed''', 'staff', 'serve_documents', 10),
('Monitor Compliance', 'Track employer garnishment payments (typically 14-day response), bank levy holds (28 days), lien responses. Follow up on non-compliance.', 'enforcement_status = ''served''', 'staff', 'monitor', 11),
('Record Payments', 'When payments received, allocate to principal, interest, and costs per state priority rules. Update balance ledger. Notify creditor.', 'enforcement_status = ''active''', 'staff', 'record_payment', 12),
('Process Debtor Exam', 'If no assets found, schedule debtor examination. Issue subpoena, file motion for contempt if debtor fails to appear. Discover hidden assets.', 'status = ''active'' AND NOT EXISTS (SELECT 1 FROM debtor_assets WHERE verified = true)', 'staff', 'debtor_exam', 13),
('File Turnover Order', 'For business debtors or hidden assets, file turnover petition to seize accounts receivable, inventory, or business income.', 'status = ''active''', 'staff', 'turnover_order', 14),
('Renewal Actions', 'Renew wage garnishments every 182 days (Michigan), renew property liens every 10 years. Track renewal dates and file timely.', 'enforcement_status = ''active''', 'staff', 'renewal', 15),
('Settlement Negotiation', 'If debtor requests settlement, calculate payoff: principal + interest + costs. Require lump sum or structured plan with security.', 'status = ''active''', 'staff', 'settlement', 16),
('Installment Plan Setup', 'If settlement includes payments, create plan in system. Set autopay if possible. Monitor for missed payments and resume enforcement immediately.', 'status = ''active''', 'staff', 'payment_plan', 17),
('Case Closure', 'Once judgment fully satisfied, file satisfaction of judgment with court ($25 fee). Release liens. Send final accounting to creditor.', 'balance_total <= 0', 'staff', 'close_case', 18),
('Dormancy Review', 'For cases inactive 12+ months, review for continued viability. Consider suspension, closure, or renewed enforcement efforts.', 'status = ''active'' AND updated_at < NOW() - INTERVAL ''12 months''', 'staff', 'dormancy_review', 19);

-- 7. Create v_case_financials view
CREATE OR REPLACE VIEW public.v_case_financials AS
SELECT
  c.id AS case_id,
  c.case_number,
  COALESCE(bl.balance_principal, c.original_judgment_amount) AS balance_principal,
  COALESCE(bl.balance_interest, 0) AS balance_interest,
  COALESCE(bl.balance_costs, 0) AS balance_costs,
  COALESCE(bl.balance_total, c.original_judgment_amount) AS balance_total,
  COALESCE(SUM(cc.amount) FILTER (WHERE cc.billable_to_client = true), 0) AS total_costs_billable,
  COALESCE(SUM(cc.amount) FILTER (WHERE cc.reimbursable_from_collection = true), 0) AS costs_to_recover,
  COALESCE(SUM(col.amount_collected), 0) AS total_collected,
  COALESCE(SUM(col.net_to_client), 0) AS net_to_client,
  COALESCE(SUM(col.net_to_jrs), 0) AS net_to_jrs,
  (COALESCE(SUM(col.amount_collected), 0) - COALESCE(SUM(cc.amount) FILTER (WHERE cc.reimbursable_from_collection = true), 0)) AS gross_profit
FROM public.cases c
LEFT JOIN LATERAL (
  SELECT 
    balance_principal,
    balance_interest,
    balance_costs,
    balance_total
  FROM public.balance_ledger
  WHERE case_id = c.id
  ORDER BY transaction_date DESC
  LIMIT 1
) bl ON true
LEFT JOIN public.case_costs cc ON cc.case_id = c.id
LEFT JOIN public.collections col ON col.case_id = c.id
GROUP BY c.id, c.case_number, c.original_judgment_amount, bl.balance_principal, bl.balance_interest, bl.balance_costs, bl.balance_total;