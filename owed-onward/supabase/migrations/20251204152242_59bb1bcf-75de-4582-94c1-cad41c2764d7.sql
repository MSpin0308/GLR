-- Create debtor_candidates table for tracking separate same-name candidates
CREATE TABLE public.debtor_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  candidate_name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  classification TEXT NOT NULL DEFAULT 'pending' CHECK (classification IN ('primary', 'secondary', 'low', 'pending')),
  match_score INTEGER DEFAULT 0 CHECK (match_score >= 0 AND match_score <= 100),
  is_confirmed_debtor BOOLEAN DEFAULT FALSE,
  anchor_comparison JSONB DEFAULT '{}'::jsonb,
  matching_factors JSONB DEFAULT '[]'::jsonb,
  disqualifying_factors JSONB DEFAULT '[]'::jsonb,
  source_searches TEXT[] DEFAULT '{}',
  first_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  review_notes TEXT
);

-- Add candidate_id to debtor_intelligence_leads
ALTER TABLE public.debtor_intelligence_leads
ADD COLUMN candidate_id UUID REFERENCES public.debtor_candidates(id);

-- Add indexes for performance
CREATE INDEX idx_debtor_candidates_case_id ON public.debtor_candidates(case_id);
CREATE INDEX idx_debtor_candidates_classification ON public.debtor_candidates(classification);
CREATE INDEX idx_debtor_candidates_match_score ON public.debtor_candidates(match_score DESC);
CREATE INDEX idx_intelligence_leads_candidate_id ON public.debtor_intelligence_leads(candidate_id);

-- Enable RLS
ALTER TABLE public.debtor_candidates ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Admin and staff can manage candidates" ON public.debtor_candidates
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));

CREATE POLICY "Creditors can view candidates for their cases" ON public.debtor_candidates
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM cases 
      WHERE cases.id = debtor_candidates.case_id 
      AND cases.creditor_id = auth.uid()
    )
  );

-- Add tier_recommendation to track investigation tier status
ALTER TABLE public.debtor_verification_scores
ADD COLUMN IF NOT EXISTS tier_recommendation TEXT DEFAULT 'tier_1' CHECK (tier_recommendation IN ('tier_1', 'tier_2', 'tier_3'));

-- Create function to update last_updated timestamp
CREATE OR REPLACE FUNCTION update_debtor_candidates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_updated = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_debtor_candidates_timestamp
  BEFORE UPDATE ON public.debtor_candidates
  FOR EACH ROW
  EXECUTE FUNCTION update_debtor_candidates_updated_at();