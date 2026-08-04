-- Add new columns to cost_catalog for 3-way cost classification
ALTER TABLE cost_catalog ADD COLUMN IF NOT EXISTS category text DEFAULT 'other';
ALTER TABLE cost_catalog ADD COLUMN IF NOT EXISTS cost_type text DEFAULT 'internal_only';
ALTER TABLE cost_catalog ADD COLUMN IF NOT EXISTS our_cost_cents integer DEFAULT 0;
ALTER TABLE cost_catalog ADD COLUMN IF NOT EXISTS bill_to_debtor_cents integer DEFAULT 0;
ALTER TABLE cost_catalog ADD COLUMN IF NOT EXISTS bill_to_client_cents integer DEFAULT 0;
ALTER TABLE cost_catalog ADD COLUMN IF NOT EXISTS markup_type text DEFAULT 'none';
ALTER TABLE cost_catalog ADD COLUMN IF NOT EXISTS markup_value numeric DEFAULT 0;

-- Add check constraint for cost_type
ALTER TABLE cost_catalog DROP CONSTRAINT IF EXISTS cost_catalog_cost_type_check;
ALTER TABLE cost_catalog ADD CONSTRAINT cost_catalog_cost_type_check 
  CHECK (cost_type IN ('internal_only', 'debtor_recoverable', 'client_billable'));

-- Add check constraint for markup_type
ALTER TABLE cost_catalog DROP CONSTRAINT IF EXISTS cost_catalog_markup_type_check;
ALTER TABLE cost_catalog ADD CONSTRAINT cost_catalog_markup_type_check 
  CHECK (markup_type IN ('none', 'fixed', 'multiplier'));

-- Migrate existing data: items with recoverable = true become debtor_recoverable
UPDATE cost_catalog 
SET cost_type = 'debtor_recoverable',
    our_cost_cents = default_amount_cents,
    bill_to_debtor_cents = default_amount_cents
WHERE recoverable = true;

-- Items with recoverable = false become internal_only
UPDATE cost_catalog 
SET cost_type = 'internal_only',
    our_cost_cents = default_amount_cents
WHERE recoverable = false OR recoverable IS NULL;

-- Assign categories based on name patterns
UPDATE cost_catalog SET category = 'filing_fees' 
WHERE LOWER(name) LIKE '%filing%' OR LOWER(name) LIKE '%court%' OR LOWER(name) LIKE '%fee%';

UPDATE cost_catalog SET category = 'skip_trace' 
WHERE LOWER(name) LIKE '%tracers%' OR LOWER(name) LIKE '%accurint%' OR LOWER(name) LIKE '%lexis%' 
   OR LOWER(name) LIKE '%work number%' OR LOWER(name) LIKE '%tlo%';

UPDATE cost_catalog SET category = 'api_services' 
WHERE LOWER(name) LIKE '%api%' OR LOWER(name) LIKE '%search%' OR LOWER(name) LIKE '%osint%'
   OR LOWER(name) LIKE '%google%' OR LOWER(name) LIKE '%ai%';

UPDATE cost_catalog SET category = 'enforcement' 
WHERE LOWER(name) LIKE '%sheriff%' OR LOWER(name) LIKE '%levy%' OR LOWER(name) LIKE '%garnishment%'
   OR LOWER(name) LIKE '%service%' OR LOWER(name) LIKE '%keeper%';

-- Delete obsolete entries
DELETE FROM cost_catalog WHERE LOWER(name) LIKE '%tlo%';
DELETE FROM cost_catalog WHERE LOWER(name) LIKE '%thomas%';

-- Add cost_catalog_id reference to case_costs if not exists
ALTER TABLE case_costs ADD COLUMN IF NOT EXISTS cost_catalog_id uuid REFERENCES cost_catalog(id);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_cost_catalog_category ON cost_catalog(category);
CREATE INDEX IF NOT EXISTS idx_cost_catalog_cost_type ON cost_catalog(cost_type);
CREATE INDEX IF NOT EXISTS idx_case_costs_cost_catalog_id ON case_costs(cost_catalog_id);