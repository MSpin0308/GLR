-- Seed cost_catalog with default pricing for skiptracing services
-- Only insert if the table is empty to avoid duplicates
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cost_catalog LIMIT 1) THEN
    INSERT INTO cost_catalog (name, default_amount_cents, recoverable) VALUES
      ('OSINT Employment Search', 200, true),
      ('OSINT Address Search', 200, true),
      ('OSINT Social Search', 150, true),
      ('Court/Sheriff Lookup', 500, true),
      ('TLOxp Report', 2500, true),
      ('Accurint Report', 3000, true),
      ('Work Number Verification', 1500, true);
  END IF;
END $$;