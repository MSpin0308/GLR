-- Create case_comments table for communication between staff and creditors
CREATE TABLE public.case_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  comment_text TEXT NOT NULL,
  is_internal BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.case_comments ENABLE ROW LEVEL SECURITY;

-- Index for performance
CREATE INDEX idx_case_comments_case_id ON public.case_comments(case_id);
CREATE INDEX idx_case_comments_created_at ON public.case_comments(created_at DESC);

-- RLS Policies
-- Staff and admins can view all comments
CREATE POLICY "Staff can view all comments"
  ON public.case_comments
  FOR SELECT
  USING (
    has_role(auth.uid(), 'staff'::app_role) OR 
    has_role(auth.uid(), 'admin'::app_role)
  );

-- Creditors can view non-internal comments on their cases
CREATE POLICY "Creditors can view their case comments"
  ON public.case_comments
  FOR SELECT
  USING (
    has_role(auth.uid(), 'creditor'::app_role) AND
    is_internal = false AND
    EXISTS (
      SELECT 1 FROM public.cases
      WHERE cases.id = case_comments.case_id
      AND cases.creditor_id = auth.uid()
    )
  );

-- Staff and admins can insert comments
CREATE POLICY "Staff can create comments"
  ON public.case_comments
  FOR INSERT
  WITH CHECK (
    has_role(auth.uid(), 'staff'::app_role) OR 
    has_role(auth.uid(), 'admin'::app_role)
  );

-- Creditors can insert non-internal comments on their cases
CREATE POLICY "Creditors can create comments on their cases"
  ON public.case_comments
  FOR INSERT
  WITH CHECK (
    has_role(auth.uid(), 'creditor'::app_role) AND
    is_internal = false AND
    EXISTS (
      SELECT 1 FROM public.cases
      WHERE cases.id = case_comments.case_id
      AND cases.creditor_id = auth.uid()
    )
  );

-- Users can update their own comments (within 15 minutes)
CREATE POLICY "Users can update own recent comments"
  ON public.case_comments
  FOR UPDATE
  USING (
    auth.uid() = user_id AND
    created_at > (NOW() - INTERVAL '15 minutes')
  );

-- Trigger for updated_at
CREATE TRIGGER update_case_comments_updated_at
  BEFORE UPDATE ON public.case_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();