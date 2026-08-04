-- Create comment_attachments table to link documents to comments
CREATE TABLE public.comment_attachments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  comment_id UUID NOT NULL REFERENCES public.case_comments(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(comment_id, document_id)
);

-- Enable RLS
ALTER TABLE public.comment_attachments ENABLE ROW LEVEL SECURITY;

-- Creditors can view attachments on comments they can see
CREATE POLICY "View attachments by comment access"
ON public.comment_attachments
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM case_comments cc
    JOIN cases c ON c.id = cc.case_id
    WHERE cc.id = comment_attachments.comment_id
    AND (
      c.creditor_id = auth.uid()
      OR c.debtor_id = auth.uid()
      OR has_role(auth.uid(), 'staff'::app_role)
      OR has_role(auth.uid(), 'admin'::app_role)
    )
  )
);

-- Staff can create attachments
CREATE POLICY "Staff can create attachments"
ON public.comment_attachments
FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'staff'::app_role)
  OR has_role(auth.uid(), 'admin'::app_role)
);

-- Creditors can create attachments on their case comments
CREATE POLICY "Creditors can create attachments on their cases"
ON public.comment_attachments
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM case_comments cc
    JOIN cases c ON c.id = cc.case_id
    WHERE cc.id = comment_attachments.comment_id
    AND c.creditor_id = auth.uid()
  )
);

-- Add index for performance
CREATE INDEX idx_comment_attachments_comment_id ON public.comment_attachments(comment_id);
CREATE INDEX idx_comment_attachments_document_id ON public.comment_attachments(document_id);