-- Phase 8: Letter Sequences Table
-- Defines automated letter campaign sequences with trigger conditions

CREATE TABLE IF NOT EXISTS public.letter_sequences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  trigger_type TEXT NOT NULL, -- 'case_status', 'days_overdue', 'payment_missed', 'enforcement_started'
  trigger_value TEXT NOT NULL, -- e.g., 'active', '30', 'first_missed'
  sequence_order INTEGER NOT NULL DEFAULT 1, -- Order in sequence (1st letter, 2nd letter, etc.)
  template_id UUID REFERENCES public.document_templates(id),
  days_after_trigger INTEGER NOT NULL DEFAULT 0, -- Days to wait after trigger before sending
  auto_approve BOOLEAN DEFAULT false, -- Auto-approve or require manual review
  stop_on_payment BOOLEAN DEFAULT true, -- Stop sequence if payment received
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.letter_sequences ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins can manage letter sequences"
  ON public.letter_sequences
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view letter sequences"
  ON public.letter_sequences
  FOR SELECT
  USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

-- Trigger for updated_at
CREATE TRIGGER update_letter_sequences_updated_at
  BEFORE UPDATE ON public.letter_sequences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Seed initial letter sequences
INSERT INTO public.letter_sequences (name, description, trigger_type, trigger_value, sequence_order, days_after_trigger, auto_approve, stop_on_payment) VALUES
('Initial Demand - Case Active', 'First demand letter when case becomes active', 'case_status', 'active', 1, 0, false, true),
('First Reminder - 30 Days', '30-day payment reminder', 'days_overdue', '30', 2, 30, true, true),
('Second Reminder - 60 Days', '60-day serious demand', 'days_overdue', '60', 3, 60, true, true),
('Final Notice - 90 Days', '90-day final notice before enforcement', 'days_overdue', '90', 4, 90, false, true),
('Enforcement Notice', 'Notice of enforcement action initiated', 'enforcement_started', 'any', 5, 0, false, false),
('Payment Arrangement Follow-up', 'Follow-up after missed payment plan payment', 'payment_missed', 'first_missed', 2, 7, true, true);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_letter_sequences_active ON public.letter_sequences(is_active, trigger_type);