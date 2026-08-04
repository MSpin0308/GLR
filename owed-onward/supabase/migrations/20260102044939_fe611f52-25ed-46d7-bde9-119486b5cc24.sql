-- Add pending_info status to case_status enum for cases awaiting additional information from the client
ALTER TYPE public.case_status ADD VALUE IF NOT EXISTS 'pending_info' AFTER 'pending_review';