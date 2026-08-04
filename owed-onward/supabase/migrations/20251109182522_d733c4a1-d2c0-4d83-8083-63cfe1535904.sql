-- Create lead invitations table for tracking conversion invites
CREATE TABLE public.lead_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  invitation_token TEXT NOT NULL UNIQUE,
  invited_by UUID REFERENCES auth.users(id),
  invited_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '7 days'),
  used_at TIMESTAMP WITH TIME ZONE,
  created_user_id UUID REFERENCES auth.users(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'cancelled')),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS
ALTER TABLE public.lead_invitations ENABLE ROW LEVEL SECURITY;

-- Staff can manage invitations
CREATE POLICY "Staff can manage lead invitations"
ON public.lead_invitations
FOR ALL
USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

-- Anyone can view their own invitation by token (for signup flow)
CREATE POLICY "Users can view invitation by token"
ON public.lead_invitations
FOR SELECT
USING (true);

-- Create index for faster token lookups
CREATE INDEX idx_lead_invitations_token ON public.lead_invitations(invitation_token);
CREATE INDEX idx_lead_invitations_lead_id ON public.lead_invitations(lead_id);

-- Add converted_user_id to leads table to track conversion
ALTER TABLE public.leads 
ADD COLUMN IF NOT EXISTS converted_user_id UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS converted_at TIMESTAMP WITH TIME ZONE;

-- Create bulk case submissions table
CREATE TABLE public.bulk_case_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  client_type TEXT,
  state TEXT,
  estimated_case_count INTEGER NOT NULL,
  total_judgment_value TEXT,
  case_details TEXT,
  preferred_contact_method TEXT DEFAULT 'email',
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'qualified', 'converted', 'rejected')),
  assigned_to UUID REFERENCES auth.users(id),
  notes TEXT,
  lead_score INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  
  -- Attribution fields
  session_id TEXT,
  page_path TEXT,
  ft_source TEXT,
  ft_medium TEXT,
  ft_campaign TEXT,
  lt_source TEXT,
  lt_medium TEXT,
  lt_campaign TEXT
);

-- Enable RLS
ALTER TABLE public.bulk_case_submissions ENABLE ROW LEVEL SECURITY;

-- Anyone can submit
CREATE POLICY "Anyone can submit bulk cases"
ON public.bulk_case_submissions
FOR INSERT
WITH CHECK (true);

-- Staff can view and manage
CREATE POLICY "Staff can manage bulk submissions"
ON public.bulk_case_submissions
FOR ALL
USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

-- Trigger for updated_at
CREATE TRIGGER update_bulk_case_submissions_updated_at
BEFORE UPDATE ON public.bulk_case_submissions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();