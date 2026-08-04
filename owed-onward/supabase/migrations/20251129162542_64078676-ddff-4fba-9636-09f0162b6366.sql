-- Phase 2: Discovery Workflow System
-- Create discovery_requests table to track interrogatories, debtor exams, subpoenas, turnover orders
CREATE TABLE IF NOT EXISTS public.discovery_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  discovery_type TEXT NOT NULL CHECK (discovery_type IN ('interrogatories', 'debtor_examination', 'subpoena_duces_tecum', 'turnover_order', 'show_cause')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'pending_response', 'response_received', 'completed', 'overdue', 'cancelled')),
  sent_date DATE,
  response_due_date DATE,
  response_received_date DATE,
  document_id UUID REFERENCES public.documents(id),
  response_document_id UUID REFERENCES public.documents(id),
  target_entity TEXT,
  target_type TEXT CHECK (target_type IN ('debtor', 'employer', 'bank', 'third_party')),
  court_hearing_date TIMESTAMP WITH TIME ZONE,
  court_hearing_location TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Phase 3: Process Server Tracking
CREATE TABLE IF NOT EXISTS public.service_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  process_server_id UUID REFERENCES public.rolodex_organizations(id),
  attempt_number INTEGER NOT NULL DEFAULT 1,
  attempt_date DATE NOT NULL,
  attempt_time TIME,
  service_address TEXT,
  result TEXT NOT NULL CHECK (result IN ('successful', 'failed_not_home', 'failed_wrong_address', 'failed_refused', 'failed_other', 'pending')),
  person_served TEXT,
  relationship_to_defendant TEXT,
  affidavit_document_id UUID REFERENCES public.documents(id),
  gps_coordinates TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_discovery_requests_case_id ON public.discovery_requests(case_id);
CREATE INDEX IF NOT EXISTS idx_discovery_requests_status ON public.discovery_requests(status);
CREATE INDEX IF NOT EXISTS idx_discovery_requests_response_due ON public.discovery_requests(response_due_date);
CREATE INDEX IF NOT EXISTS idx_service_attempts_document_id ON public.service_attempts(document_id);
CREATE INDEX IF NOT EXISTS idx_service_attempts_case_id ON public.service_attempts(case_id);
CREATE INDEX IF NOT EXISTS idx_service_attempts_process_server_id ON public.service_attempts(process_server_id);

-- Enable RLS
ALTER TABLE public.discovery_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_attempts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for discovery_requests
CREATE POLICY "Admin and staff can view all discovery requests"
ON public.discovery_requests FOR SELECT
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Admin and staff can insert discovery requests"
ON public.discovery_requests FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Admin and staff can update discovery requests"
ON public.discovery_requests FOR UPDATE
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Admin and staff can delete discovery requests"
ON public.discovery_requests FOR DELETE
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

-- RLS Policies for service_attempts
CREATE POLICY "Admin and staff can view all service attempts"
ON public.service_attempts FOR SELECT
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Admin and staff can insert service attempts"
ON public.service_attempts FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Admin and staff can update service attempts"
ON public.service_attempts FOR UPDATE
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Admin and staff can delete service attempts"
ON public.service_attempts FOR DELETE
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

-- Triggers for updated_at
CREATE TRIGGER update_discovery_requests_updated_at
BEFORE UPDATE ON public.discovery_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_service_attempts_updated_at
BEFORE UPDATE ON public.service_attempts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert discovery template records
INSERT INTO public.document_templates (document_type, name, description, template_file_path, merge_fields, category, is_active, state)
VALUES 
-- Michigan Discovery Templates
('discovery', 'Michigan Written Interrogatories', 'Written interrogatories to judgment debtor under MCR 2.309', 'templates/discovery/mi_interrogatories.docx', 
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_date", "judgment_amount", "current_balance"]'::jsonb, 
 'discovery', true, 'MI'),
('discovery', 'Michigan Debtor Examination', 'Order for debtor examination under MCR 2.621', 'templates/discovery/mi_debtor_exam.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_date", "judgment_amount", "hearing_date", "hearing_time", "hearing_location"]'::jsonb,
 'discovery', true, 'MI'),
('discovery', 'Michigan Subpoena Duces Tecum', 'Subpoena for production of documents', 'templates/discovery/mi_subpoena.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "target_name", "target_address", "documents_requested", "production_date"]'::jsonb,
 'discovery', true, 'MI'),
('discovery', 'Michigan Turnover Order', 'Motion and order for turnover of non-exempt assets', 'templates/discovery/mi_turnover.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_amount", "current_balance", "asset_description"]'::jsonb,
 'discovery', true, 'MI'),
('discovery', 'Michigan Order to Show Cause', 'Order to show cause for contempt/failure to comply', 'templates/discovery/mi_show_cause.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "hearing_date", "hearing_time", "violation_description"]'::jsonb,
 'discovery', true, 'MI'),

-- Indiana Discovery Templates
('discovery', 'Indiana Written Interrogatories', 'Written interrogatories under Indiana Trial Rule 33', 'templates/discovery/in_interrogatories.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_date", "judgment_amount", "current_balance"]'::jsonb,
 'discovery', true, 'IN'),
('discovery', 'Indiana Debtor Examination', 'Proceedings supplemental under IC 34-55-8', 'templates/discovery/in_debtor_exam.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_date", "judgment_amount", "hearing_date", "hearing_time", "hearing_location"]'::jsonb,
 'discovery', true, 'IN'),
('discovery', 'Indiana Subpoena Duces Tecum', 'Subpoena for production under Indiana Trial Rule 45', 'templates/discovery/in_subpoena.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "target_name", "target_address", "documents_requested", "production_date"]'::jsonb,
 'discovery', true, 'IN'),
('discovery', 'Indiana Turnover Order', 'Motion for turnover of assets', 'templates/discovery/in_turnover.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_amount", "current_balance", "asset_description"]'::jsonb,
 'discovery', true, 'IN'),
('discovery', 'Indiana Order to Show Cause', 'Motion for contempt citation', 'templates/discovery/in_show_cause.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "hearing_date", "hearing_time", "violation_description"]'::jsonb,
 'discovery', true, 'IN'),

-- Illinois Discovery Templates
('discovery', 'Illinois Citation to Discover Assets', 'Citation to discover assets under 735 ILCS 5/2-1402', 'templates/discovery/il_interrogatories.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_date", "judgment_amount", "current_balance"]'::jsonb,
 'discovery', true, 'IL'),
('discovery', 'Illinois Citation Examination', 'Citation examination under 735 ILCS 5/2-1402', 'templates/discovery/il_debtor_exam.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_date", "judgment_amount", "hearing_date", "hearing_time", "hearing_location"]'::jsonb,
 'discovery', true, 'IL'),
('discovery', 'Illinois Third-Party Citation', 'Third-party citation subpoena', 'templates/discovery/il_subpoena.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "target_name", "target_address", "documents_requested", "production_date"]'::jsonb,
 'discovery', true, 'IL'),
('discovery', 'Illinois Turnover Order', 'Motion for turnover order', 'templates/discovery/il_turnover.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_amount", "current_balance", "asset_description"]'::jsonb,
 'discovery', true, 'IL'),
('discovery', 'Illinois Rule to Show Cause', 'Petition for rule to show cause', 'templates/discovery/il_show_cause.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "hearing_date", "hearing_time", "violation_description"]'::jsonb,
 'discovery', true, 'IL'),

-- Wisconsin Discovery Templates
('discovery', 'Wisconsin Debtor Examination', 'Examination of judgment debtor under WI Stat 816', 'templates/discovery/wi_interrogatories.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_date", "judgment_amount", "current_balance"]'::jsonb,
 'discovery', true, 'WI'),
('discovery', 'Wisconsin Supplemental Proceedings', 'Supplemental proceedings under WI Stat 816.04', 'templates/discovery/wi_debtor_exam.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_date", "judgment_amount", "hearing_date", "hearing_time", "hearing_location"]'::jsonb,
 'discovery', true, 'WI'),
('discovery', 'Wisconsin Subpoena Duces Tecum', 'Subpoena for document production', 'templates/discovery/wi_subpoena.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "target_name", "target_address", "documents_requested", "production_date"]'::jsonb,
 'discovery', true, 'WI'),
('discovery', 'Wisconsin Turnover Order', 'Application for turnover of property', 'templates/discovery/wi_turnover.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_amount", "current_balance", "asset_description"]'::jsonb,
 'discovery', true, 'WI'),
('discovery', 'Wisconsin Contempt Motion', 'Motion for contempt/body attachment', 'templates/discovery/wi_show_cause.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "hearing_date", "hearing_time", "violation_description"]'::jsonb,
 'discovery', true, 'WI'),

-- Minnesota Discovery Templates
('discovery', 'Minnesota Judgment Debtor Disclosure', 'Judgment debtor disclosure under MN Stat 548.23', 'templates/discovery/mn_interrogatories.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_date", "judgment_amount", "current_balance"]'::jsonb,
 'discovery', true, 'MN'),
('discovery', 'Minnesota Disclosure Hearing', 'Order for disclosure hearing under MN Stat 548.23', 'templates/discovery/mn_debtor_exam.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_date", "judgment_amount", "hearing_date", "hearing_time", "hearing_location"]'::jsonb,
 'discovery', true, 'MN'),
('discovery', 'Minnesota Subpoena Duces Tecum', 'Subpoena for production of documents', 'templates/discovery/mn_subpoena.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "target_name", "target_address", "documents_requested", "production_date"]'::jsonb,
 'discovery', true, 'MN'),
('discovery', 'Minnesota Turnover Order', 'Motion for order compelling turnover', 'templates/discovery/mn_turnover.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_amount", "current_balance", "asset_description"]'::jsonb,
 'discovery', true, 'MN'),
('discovery', 'Minnesota Contempt Motion', 'Motion for contempt of court', 'templates/discovery/mn_show_cause.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "hearing_date", "hearing_time", "violation_description"]'::jsonb,
 'discovery', true, 'MN'),

-- Sheriff Levy Instructions Templates
('sheriff_instructions', 'Michigan Sheriff Levy Instructions', 'Instructions to sheriff for levy execution', 'templates/sheriff/mi_levy_instructions.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_amount", "current_balance", "levy_type", "asset_description", "asset_address", "sheriff_department", "sheriff_address"]'::jsonb,
 'enforcement', true, 'MI'),
('sheriff_instructions', 'Indiana Sheriff Levy Instructions', 'Instructions to sheriff for levy execution', 'templates/sheriff/in_levy_instructions.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_amount", "current_balance", "levy_type", "asset_description", "asset_address", "sheriff_department", "sheriff_address"]'::jsonb,
 'enforcement', true, 'IN'),
('sheriff_instructions', 'Illinois Sheriff Levy Instructions', 'Instructions to sheriff for levy execution', 'templates/sheriff/il_levy_instructions.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_amount", "current_balance", "levy_type", "asset_description", "asset_address", "sheriff_department", "sheriff_address"]'::jsonb,
 'enforcement', true, 'IL'),
('sheriff_instructions', 'Wisconsin Sheriff Levy Instructions', 'Instructions to sheriff for levy execution', 'templates/sheriff/wi_levy_instructions.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_amount", "current_balance", "levy_type", "asset_description", "asset_address", "sheriff_department", "sheriff_address"]'::jsonb,
 'enforcement', true, 'WI'),
('sheriff_instructions', 'Minnesota Sheriff Levy Instructions', 'Instructions to sheriff for levy execution', 'templates/sheriff/mn_levy_instructions.docx',
 '["creditor_name", "debtor_name", "case_number", "court_name", "court_case_number", "judgment_amount", "current_balance", "levy_type", "asset_description", "asset_address", "sheriff_department", "sheriff_address"]'::jsonb,
 'enforcement', true, 'MN'),

-- Service Affidavit Template
('service_affidavit', 'Affidavit of Service', 'Generic affidavit of service/proof of service', 'templates/service/affidavit_of_service.docx',
 '["server_name", "server_address", "debtor_name", "service_address", "service_date", "service_time", "document_served", "service_method", "person_served", "relationship"]'::jsonb,
 'service', true, NULL)
ON CONFLICT DO NOTHING;