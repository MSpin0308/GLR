-- Add queue management columns to debtor_conflicts table
ALTER TABLE debtor_conflicts ADD COLUMN IF NOT EXISTS queue_position INTEGER DEFAULT 1;
ALTER TABLE debtor_conflicts ADD COLUMN IF NOT EXISTS precedence_case_id UUID REFERENCES cases(id);
ALTER TABLE debtor_conflicts ADD COLUMN IF NOT EXISTS active_enforcement_type TEXT;
ALTER TABLE debtor_conflicts ADD COLUMN IF NOT EXISTS enforcement_started_at TIMESTAMPTZ;
ALTER TABLE debtor_conflicts ADD COLUMN IF NOT EXISTS estimated_completion TIMESTAMPTZ;
ALTER TABLE debtor_conflicts ADD COLUMN IF NOT EXISTS client1_notified_at TIMESTAMPTZ;
ALTER TABLE debtor_conflicts ADD COLUMN IF NOT EXISTS client2_notified_at TIMESTAMPTZ;

-- Create index for faster queue lookups
CREATE INDEX IF NOT EXISTS idx_debtor_conflicts_queue ON debtor_conflicts(precedence_case_id, queue_position) WHERE status != 'resolved';