-- Create Rolodex system tables

-- Jurisdictions: Stores location data for filtering and linking
CREATE TABLE IF NOT EXISTS public.rolodex_jurisdictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state TEXT,
  county TEXT,
  city TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Organizations: Core Rolodex entity
CREATE TABLE IF NOT EXISTS public.rolodex_organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name TEXT NOT NULL,
  display_name TEXT,
  org_type TEXT NOT NULL CHECK (org_type IN ('employer', 'bank', 'court', 'sheriff', 'process_server', 'agency', 'other')),
  ein TEXT,
  website TEXT,
  notes TEXT,
  jurisdiction_id UUID REFERENCES public.rolodex_jurisdictions(id) ON DELETE SET NULL,
  data_quality_score INTEGER DEFAULT 50 CHECK (data_quality_score >= 0 AND data_quality_score <= 100),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Contact Methods: Addresses, phones, emails, faxes, portals
CREATE TABLE IF NOT EXISTS public.rolodex_contact_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type TEXT NOT NULL CHECK (owner_type IN ('organization', 'person', 'department')),
  owner_id UUID NOT NULL,
  method_type TEXT NOT NULL CHECK (method_type IN ('address', 'phone', 'email', 'fax', 'portal')),
  value TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  postal TEXT,
  country TEXT DEFAULT 'USA',
  is_primary BOOLEAN DEFAULT false,
  last_verified_at TIMESTAMPTZ,
  verification_source TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Contacts: People associated with organizations
CREATE TABLE IF NOT EXISTS public.rolodex_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.rolodex_organizations(id) ON DELETE CASCADE,
  department_id UUID,
  full_name TEXT NOT NULL,
  title TEXT,
  preferred_channel TEXT DEFAULT 'none',
  dnc BOOLEAN DEFAULT false,
  notes TEXT,
  data_quality_score INTEGER DEFAULT 50 CHECK (data_quality_score >= 0 AND data_quality_score <= 100),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Departments: Organizational units within organizations
CREATE TABLE IF NOT EXISTS public.rolodex_departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.rolodex_organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Organization Roles: Links organizations to cases, enforcement actions, assets
CREATE TABLE IF NOT EXISTS public.rolodex_org_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.rolodex_organizations(id) ON DELETE CASCADE,
  related_type TEXT NOT NULL CHECK (related_type IN ('case', 'enforcement_action', 'asset')),
  related_id UUID NOT NULL,
  role TEXT NOT NULL,
  valid_from DATE,
  valid_to DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_rolodex_orgs_type ON public.rolodex_organizations(org_type);
CREATE INDEX idx_rolodex_orgs_jurisdiction ON public.rolodex_organizations(jurisdiction_id);
CREATE INDEX idx_rolodex_orgs_name ON public.rolodex_organizations(legal_name);
CREATE INDEX idx_rolodex_contact_methods_owner ON public.rolodex_contact_methods(owner_type, owner_id);
CREATE INDEX idx_rolodex_contacts_org ON public.rolodex_contacts(organization_id);
CREATE INDEX idx_rolodex_depts_org ON public.rolodex_departments(organization_id);
CREATE INDEX idx_rolodex_org_roles_org ON public.rolodex_org_roles(organization_id);
CREATE INDEX idx_rolodex_org_roles_related ON public.rolodex_org_roles(related_type, related_id);

-- Enable RLS
ALTER TABLE public.rolodex_jurisdictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rolodex_organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rolodex_contact_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rolodex_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rolodex_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rolodex_org_roles ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Admin/staff can manage, creditors can read
CREATE POLICY "Admin can manage jurisdictions" ON public.rolodex_jurisdictions
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admin can manage organizations" ON public.rolodex_organizations
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Creditors can read organizations" ON public.rolodex_organizations
  FOR SELECT USING (public.has_role(auth.uid(), 'creditor'::public.app_role));

CREATE POLICY "Admin can manage contact methods" ON public.rolodex_contact_methods
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Creditors can read contact methods" ON public.rolodex_contact_methods
  FOR SELECT USING (public.has_role(auth.uid(), 'creditor'::public.app_role));

CREATE POLICY "Admin can manage contacts" ON public.rolodex_contacts
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admin can manage departments" ON public.rolodex_departments
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admin can manage org roles" ON public.rolodex_org_roles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Creditors can create org roles" ON public.rolodex_org_roles
  FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'creditor'::public.app_role));

CREATE POLICY "Creditors can read org roles" ON public.rolodex_org_roles
  FOR SELECT USING (public.has_role(auth.uid(), 'creditor'::public.app_role));