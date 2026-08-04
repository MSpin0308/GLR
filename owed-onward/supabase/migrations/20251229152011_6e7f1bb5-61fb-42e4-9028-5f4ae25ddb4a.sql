-- Make user_id nullable on notifications table to support lead/invitation emails
-- (leads don't have user accounts yet)
ALTER TABLE public.notifications 
ALTER COLUMN user_id DROP NOT NULL;