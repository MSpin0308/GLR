-- Add tags column to enforcement_procedures
ALTER TABLE public.enforcement_procedures 
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Add tags column to enforcement_forms
ALTER TABLE public.enforcement_forms 
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Create enforcement_decision_trees table for master workflow branching logic
CREATE TABLE IF NOT EXISTS public.enforcement_decision_trees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_code TEXT NOT NULL,
  tree_name TEXT NOT NULL,
  order_number INTEGER NOT NULL DEFAULT 1,
  decision_point TEXT NOT NULL,
  decision_description TEXT,
  yes_next_step TEXT,
  no_next_step TEXT,
  leads_to_procedure_type TEXT,
  is_start_point BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on decision trees
ALTER TABLE public.enforcement_decision_trees ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for decision trees (admin only)
CREATE POLICY "Admins can manage decision trees"
  ON public.enforcement_decision_trees
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Create index for efficient state lookups
CREATE INDEX IF NOT EXISTS idx_decision_trees_state ON public.enforcement_decision_trees(state_code);
CREATE INDEX IF NOT EXISTS idx_enforcement_procedures_tags ON public.enforcement_procedures USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_enforcement_forms_tags ON public.enforcement_forms USING GIN(tags);