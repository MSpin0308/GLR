-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create enums for type safety
CREATE TYPE public.app_role AS ENUM ('admin', 'staff', 'creditor', 'debtor');
CREATE TYPE public.case_status AS ENUM ('pending_review', 'active', 'settled', 'closed', 'dormant', 'legal_action');
CREATE TYPE public.payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded', 'cancelled');
CREATE TYPE public.payment_method AS ENUM ('credit_card', 'ach', 'wire', 'check', 'cash', 'other');
CREATE TYPE public.document_type AS ENUM ('judgment', 'payment_proof', 'settlement', 'correspondence', 'legal', 'other');
CREATE TYPE public.transaction_type AS ENUM ('payment', 'interest_accrual', 'cost_added', 'adjustment', 'payout');

-- ============================================================================
-- CORE TABLES
-- ============================================================================

-- Profiles table (extends auth.users with additional info)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  company_name TEXT,
  phone TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- User roles table (separate for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, role)
);

-- Organizations (for creditors)
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  tax_id TEXT,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  pricing_plan_id UUID,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Link users to organizations
CREATE TABLE public.organization_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(organization_id, user_id)
);

-- Pricing plans
CREATE TABLE public.pricing_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  base_commission_rate DECIMAL(5,2) NOT NULL DEFAULT 50.00, -- percentage
  tier_5_discount DECIMAL(5,2) DEFAULT 0, -- discount for 5+ cases
  tier_10_discount DECIMAL(5,2) DEFAULT 0, -- discount for 10+ cases
  tier_25_discount DECIMAL(5,2) DEFAULT 0, -- discount for 25+ cases
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Interest rules by state
CREATE TABLE public.interest_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  state TEXT NOT NULL UNIQUE,
  annual_rate DECIMAL(5,2) NOT NULL, -- percentage per year
  compound_frequency TEXT DEFAULT 'simple', -- simple, daily, monthly, annually
  is_active BOOLEAN DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Cases (judgments)
CREATE TABLE public.cases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_number TEXT NOT NULL UNIQUE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  creditor_id UUID NOT NULL REFERENCES public.profiles(id),
  debtor_id UUID REFERENCES public.profiles(id),
  
  -- Debtor information (stored even if no user account yet)
  debtor_name TEXT NOT NULL,
  debtor_email TEXT,
  debtor_phone TEXT,
  debtor_ssn_last4 TEXT, -- encrypted
  debtor_address_line1 TEXT,
  debtor_address_line2 TEXT,
  debtor_city TEXT,
  debtor_state TEXT,
  debtor_zip_code TEXT,
  
  -- Judgment details
  original_judgment_amount DECIMAL(12,2) NOT NULL,
  judgment_date DATE NOT NULL,
  court_name TEXT,
  court_case_number TEXT,
  judgment_state TEXT NOT NULL,
  
  -- Status and assignment
  status case_status NOT NULL DEFAULT 'pending_review',
  assigned_staff_id UUID REFERENCES public.profiles(id),
  
  -- Metadata
  notes TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Balance ledger (tracks all financial transactions per case)
CREATE TABLE public.balance_ledger (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  transaction_type transaction_type NOT NULL,
  
  -- Amounts (positive for debits to debtor, negative for credits/payments)
  principal_amount DECIMAL(12,2) DEFAULT 0,
  interest_amount DECIMAL(12,2) DEFAULT 0,
  cost_amount DECIMAL(12,2) DEFAULT 0,
  total_amount DECIMAL(12,2) NOT NULL,
  
  -- Running balance after this transaction
  balance_principal DECIMAL(12,2) NOT NULL,
  balance_interest DECIMAL(12,2) NOT NULL,
  balance_costs DECIMAL(12,2) NOT NULL,
  balance_total DECIMAL(12,2) NOT NULL,
  
  -- Reference to related entities
  payment_id UUID,
  
  description TEXT,
  transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Payment plans
CREATE TABLE public.payment_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  total_amount DECIMAL(12,2) NOT NULL,
  installment_amount DECIMAL(12,2) NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'monthly', -- weekly, biweekly, monthly
  start_date DATE NOT NULL,
  end_date DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Payments
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  payment_plan_id UUID REFERENCES public.payment_plans(id),
  
  amount DECIMAL(12,2) NOT NULL,
  payment_method payment_method NOT NULL,
  payment_status payment_status NOT NULL DEFAULT 'pending',
  
  -- Payment processor details
  transaction_id TEXT, -- external processor transaction ID
  processor_response JSONB,
  
  -- Allocation of payment
  allocated_to_principal DECIMAL(12,2) DEFAULT 0,
  allocated_to_interest DECIMAL(12,2) DEFAULT 0,
  allocated_to_costs DECIMAL(12,2) DEFAULT 0,
  
  payment_date TIMESTAMPTZ,
  processed_at TIMESTAMPTZ,
  failed_reason TEXT,
  
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Documents
CREATE TABLE public.documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id),
  
  document_type document_type NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL, -- storage bucket path
  file_size INTEGER,
  mime_type TEXT,
  
  -- E-signature tracking
  requires_signature BOOLEAN DEFAULT FALSE,
  signed_at TIMESTAMPTZ,
  signed_by UUID REFERENCES public.profiles(id),
  signature_data JSONB,
  
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Audit log (track all important actions)
CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL, -- 'case', 'payment', 'user', etc.
  entity_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES for performance
-- ============================================================================

CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_role ON public.user_roles(role);
CREATE INDEX idx_cases_organization_id ON public.cases(organization_id);
CREATE INDEX idx_cases_creditor_id ON public.cases(creditor_id);
CREATE INDEX idx_cases_debtor_id ON public.cases(debtor_id);
CREATE INDEX idx_cases_status ON public.cases(status);
CREATE INDEX idx_cases_assigned_staff_id ON public.cases(assigned_staff_id);
CREATE INDEX idx_balance_ledger_case_id ON public.balance_ledger(case_id);
CREATE INDEX idx_balance_ledger_transaction_date ON public.balance_ledger(transaction_date);
CREATE INDEX idx_payments_case_id ON public.payments(case_id);
CREATE INDEX idx_payments_status ON public.payments(payment_status);
CREATE INDEX idx_documents_case_id ON public.documents(case_id);
CREATE INDEX idx_audit_log_user_id ON public.audit_log(user_id);
CREATE INDEX idx_audit_log_entity ON public.audit_log(entity_type, entity_id);
CREATE INDEX idx_organization_members_org ON public.organization_members(organization_id);
CREATE INDEX idx_organization_members_user ON public.organization_members(user_id);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to check if user has a specific role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Updated_at triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_pricing_plans_updated_at BEFORE UPDATE ON public.pricing_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_interest_rules_updated_at BEFORE UPDATE ON public.interest_rules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_cases_updated_at BEFORE UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_payment_plans_updated_at BEFORE UPDATE ON public.payment_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interest_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.balance_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Staff can view profiles" ON public.profiles
  FOR SELECT USING (public.has_role(auth.uid(), 'staff'));

-- User roles policies
CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all roles" ON public.user_roles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Organizations policies
CREATE POLICY "Creditors can view own organizations" ON public.organizations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.organization_members
      WHERE organization_id = organizations.id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all organizations" ON public.organizations
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Staff can view all organizations" ON public.organizations
  FOR SELECT USING (public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Creditors can create organizations" ON public.organizations
  FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'creditor'));

-- Cases policies
CREATE POLICY "Creditors can view own cases" ON public.cases
  FOR SELECT USING (
    public.has_role(auth.uid(), 'creditor') AND
    (creditor_id = auth.uid() OR 
     EXISTS (SELECT 1 FROM public.organization_members 
             WHERE organization_id = cases.organization_id AND user_id = auth.uid()))
  );

CREATE POLICY "Debtors can view own cases" ON public.cases
  FOR SELECT USING (
    public.has_role(auth.uid(), 'debtor') AND debtor_id = auth.uid()
  );

CREATE POLICY "Staff can view all cases" ON public.cases
  FOR SELECT USING (public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Admins can manage all cases" ON public.cases
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Staff can manage cases" ON public.cases
  FOR ALL USING (public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Creditors can create cases" ON public.cases
  FOR INSERT WITH CHECK (
    public.has_role(auth.uid(), 'creditor') AND
    EXISTS (SELECT 1 FROM public.organization_members 
            WHERE organization_id = cases.organization_id AND user_id = auth.uid())
  );

-- Balance ledger policies
CREATE POLICY "View balance by case access" ON public.balance_ledger
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.cases 
      WHERE id = balance_ledger.case_id 
      AND (
        creditor_id = auth.uid() OR 
        debtor_id = auth.uid() OR
        public.has_role(auth.uid(), 'staff') OR
        public.has_role(auth.uid(), 'admin')
      )
    )
  );

-- Payments policies
CREATE POLICY "View payments by case access" ON public.payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.cases 
      WHERE id = payments.case_id 
      AND (
        creditor_id = auth.uid() OR 
        debtor_id = auth.uid() OR
        public.has_role(auth.uid(), 'staff') OR
        public.has_role(auth.uid(), 'admin')
      )
    )
  );

CREATE POLICY "Debtors can create payments" ON public.payments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.cases 
      WHERE id = payments.case_id AND debtor_id = auth.uid()
    )
  );

CREATE POLICY "Staff can manage payments" ON public.payments
  FOR ALL USING (public.has_role(auth.uid(), 'staff') OR public.has_role(auth.uid(), 'admin'));

-- Documents policies
CREATE POLICY "View documents by case access" ON public.documents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.cases 
      WHERE id = documents.case_id 
      AND (
        creditor_id = auth.uid() OR 
        debtor_id = auth.uid() OR
        public.has_role(auth.uid(), 'staff') OR
        public.has_role(auth.uid(), 'admin')
      )
    )
  );

CREATE POLICY "Upload documents with case access" ON public.documents
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.cases 
      WHERE id = documents.case_id 
      AND (
        creditor_id = auth.uid() OR 
        public.has_role(auth.uid(), 'staff') OR
        public.has_role(auth.uid(), 'admin')
      )
    )
  );

-- Audit log policies (read-only for admins/staff)
CREATE POLICY "Admins can view audit log" ON public.audit_log
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Staff can view audit log" ON public.audit_log
  FOR SELECT USING (public.has_role(auth.uid(), 'staff'));

-- Pricing plans and interest rules (read for all, write for admin)
CREATE POLICY "All authenticated users can view pricing plans" ON public.pricing_plans
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage pricing plans" ON public.pricing_plans
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "All authenticated users can view interest rules" ON public.interest_rules
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage interest rules" ON public.interest_rules
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Organization members policies
CREATE POLICY "View own memberships" ON public.organization_members
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage memberships" ON public.organization_members
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- SEED DATA
-- ============================================================================

-- Insert default pricing plan
INSERT INTO public.pricing_plans (name, base_commission_rate, tier_5_discount, tier_10_discount, tier_25_discount)
VALUES ('Standard Plan', 50.00, 5.00, 10.00, 15.00);

-- Insert common interest rules (sample states)
INSERT INTO public.interest_rules (state, annual_rate, compound_frequency, notes)
VALUES 
  ('CA', 10.00, 'simple', 'California judgment interest rate'),
  ('TX', 5.00, 'simple', 'Texas judgment interest rate'),
  ('NY', 9.00, 'simple', 'New York judgment interest rate'),
  ('FL', 6.00, 'simple', 'Florida judgment interest rate');