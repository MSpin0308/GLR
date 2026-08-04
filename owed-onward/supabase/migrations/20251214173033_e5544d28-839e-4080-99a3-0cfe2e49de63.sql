-- Add on_hold status to case_status enum for paused onboarding cases
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'on_hold';