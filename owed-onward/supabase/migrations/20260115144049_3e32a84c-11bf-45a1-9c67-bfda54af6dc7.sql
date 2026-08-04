-- Create table to track step completion per enforcement action
CREATE TABLE public.enforcement_action_steps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  enforcement_action_id UUID NOT NULL REFERENCES public.enforcement_actions(id) ON DELETE CASCADE,
  procedure_id UUID REFERENCES public.enforcement_procedures(id) ON DELETE SET NULL,
  step_number INTEGER NOT NULL,
  step_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'blocked', 'completed', 'skipped')),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  blocked_until_date TIMESTAMP WITH TIME ZONE,
  blocking_reason TEXT,
  notes TEXT,
  completed_by UUID REFERENCES public.profiles(id),
  document_ids UUID[] DEFAULT '{}',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add unique constraint for enforcement_action + step_number
ALTER TABLE public.enforcement_action_steps
ADD CONSTRAINT unique_enforcement_step UNIQUE (enforcement_action_id, step_number);

-- Enable RLS
ALTER TABLE public.enforcement_action_steps ENABLE ROW LEVEL SECURITY;

-- Policies for admin access (using user_roles table)
CREATE POLICY "Admins can manage enforcement action steps"
ON public.enforcement_action_steps
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('admin', 'staff')
  )
);

-- Add track column to enforcement_actions for MN wage garnishment track selection
ALTER TABLE public.enforcement_actions
ADD COLUMN IF NOT EXISTS workflow_track TEXT;

-- Add index for faster lookups
CREATE INDEX idx_enforcement_action_steps_action_id 
ON public.enforcement_action_steps(enforcement_action_id);

CREATE INDEX idx_enforcement_action_steps_status 
ON public.enforcement_action_steps(status);

-- Trigger for updated_at
CREATE TRIGGER update_enforcement_action_steps_updated_at
BEFORE UPDATE ON public.enforcement_action_steps
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();