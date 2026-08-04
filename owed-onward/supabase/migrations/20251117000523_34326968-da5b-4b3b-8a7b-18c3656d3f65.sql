-- Create user_achievements table for tracking personal milestones
CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_type TEXT NOT NULL,
  achievement_name TEXT NOT NULL,
  achievement_description TEXT,
  achieved_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for faster queries
CREATE INDEX idx_user_achievements_user_id ON public.user_achievements(user_id);
CREATE INDEX idx_user_achievements_type ON public.user_achievements(achievement_type);
CREATE INDEX idx_user_achievements_achieved_at ON public.user_achievements(achieved_at);

-- Enable RLS
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own achievements
CREATE POLICY "Users can view own achievements"
  ON public.user_achievements
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: System can insert achievements (via triggers or functions)
CREATE POLICY "System can insert achievements"
  ON public.user_achievements
  FOR INSERT
  WITH CHECK (true);

-- Create function to award achievements
CREATE OR REPLACE FUNCTION public.award_achievement(
  p_user_id UUID,
  p_achievement_type TEXT,
  p_achievement_name TEXT,
  p_achievement_description TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_achievement_id UUID;
BEGIN
  -- Check if achievement already exists for today
  SELECT id INTO v_achievement_id
  FROM user_achievements
  WHERE user_id = p_user_id
    AND achievement_type = p_achievement_type
    AND achieved_at >= CURRENT_DATE
    AND achieved_at < CURRENT_DATE + INTERVAL '1 day';
  
  -- If not exists, create it
  IF v_achievement_id IS NULL THEN
    INSERT INTO user_achievements (
      user_id,
      achievement_type,
      achievement_name,
      achievement_description,
      metadata
    ) VALUES (
      p_user_id,
      p_achievement_type,
      p_achievement_name,
      p_achievement_description,
      p_metadata
    )
    RETURNING id INTO v_achievement_id;
  END IF;
  
  RETURN v_achievement_id;
END;
$$;

COMMENT ON TABLE public.user_achievements IS 'Tracks user achievements and personal milestones';
COMMENT ON FUNCTION public.award_achievement IS 'Awards an achievement to a user (once per day per type)';