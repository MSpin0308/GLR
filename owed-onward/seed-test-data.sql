-- =====================================================
-- SEED DATA FOR THREE-TIER CONTRACT WORKFLOW TESTING
-- =====================================================
-- Run this in Supabase SQL Editor to create test data
-- for all three tiers of the contract system

-- =====================================================
-- CLEANUP EXISTING TEST DATA (Optional)
-- =====================================================
-- Uncomment to start fresh:
-- DELETE FROM cases WHERE case_number LIKE 'TEST-%';
-- DELETE FROM organizations WHERE name LIKE '%TEST%';
-- DELETE FROM bulk_case_submissions WHERE email LIKE '%test-tier%';

-- =====================================================
-- TIER 1: SINGLE JUDGMENT CREDITOR
-- =====================================================

-- Create test organization for single creditor
INSERT INTO organizations (
  id,
  name,
  contact_email,
  contact_phone,
  address_line1,
  city,
  state,
  zip_code,
  contract_type,
  is_individual
) VALUES (
  gen_random_uuid(),
  'TEST - Single Case Creditor LLC',
  'test-tier1@example.com',
  '555-0001',
  '123 Single St',
  'Detroit',
  'MI',
  '48201',
  'standard',
  false
) ON CONFLICT DO NOTHING;

-- Create test creditor user for Tier 1
-- Note: This creates the auth user record, but password must be set via Supabase dashboard
DO $$
DECLARE
  v_org_id UUID;
  v_user_id UUID := gen_random_uuid();
BEGIN
  -- Get organization ID
  SELECT id INTO v_org_id FROM organizations WHERE email = 'test-tier1@example.com';
  
  -- Insert profile (will be created by auth trigger in production)
  INSERT INTO profiles (id, email, full_name)
  VALUES (v_user_id, 'test-tier1@example.com', 'Tier 1 Test User')
  ON CONFLICT (id) DO NOTHING;
  
  -- Assign creditor role
  INSERT INTO user_roles (user_id, role)
  VALUES (v_user_id, 'creditor')
  ON CONFLICT DO NOTHING;
  
  -- Add to organization
  INSERT INTO organization_members (organization_id, user_id)
  VALUES (v_org_id, v_user_id)
  ON CONFLICT DO NOTHING;
END $$;

-- Create first single case for Tier 1
INSERT INTO cases (
  case_number,
  debtor_name,
  debtor_email,
  debtor_phone,
  debtor_address_line1,
  debtor_city,
  debtor_state,
  debtor_zip_code,
  original_judgment_amount,
  judgment_date,
  judgment_state,
  court_name,
  court_case_number,
  organization_id,
  creditor_id,
  status,
  has_original_judgment_copy,
  previously_assigned,
  is_default_judgment
) VALUES (
  'TEST-TIER1-001',
  'John Test Debtor',
  'debtor1@example.com',
  '555-1001',
  '456 Debtor Ave',
  'Detroit',
  'MI',
  '48202',
  15000.00,
  '2024-01-15',
  'MI',
  'Wayne County Circuit Court',
  '24-CC-001234',
  (SELECT id FROM organizations WHERE name = 'TEST - Single Case Creditor LLC'),
  (SELECT id FROM profiles WHERE email = 'test-tier1@example.com'),
  'pending_review',
  true,
  false,
  false
);

-- =====================================================
-- TIER 2: MULTIPLE JUDGMENT CREDITOR
-- =====================================================

-- Create test organization for batch creditor
INSERT INTO organizations (
  id,
  name,
  contact_email,
  contact_phone,
  address_line1,
  city,
  state,
  zip_code,
  contract_type,
  is_individual
) VALUES (
  gen_random_uuid(),
  'TEST - Batch Creditor Corp',
  'test-tier2@example.com',
  '555-0002',
  '789 Batch Blvd',
  'Grand Rapids',
  'MI',
  '49503',
  'standard',
  false
) ON CONFLICT DO NOTHING;

-- Create batch ID for test batch
DO $$
DECLARE
  v_batch_id UUID := gen_random_uuid();
  v_org_id UUID;
  v_user_id UUID := gen_random_uuid();
BEGIN
  -- Get organization ID
  SELECT id INTO v_org_id FROM organizations WHERE name = 'TEST - Batch Creditor Corp';
  
  -- Insert profile
  INSERT INTO profiles (id, email, full_name)
  VALUES (v_user_id, 'test-tier2@example.com', 'Tier 2 Test User')
  ON CONFLICT (id) DO NOTHING;
  
  -- Assign role
  INSERT INTO user_roles (user_id, role)
  VALUES (v_user_id, 'creditor')
  ON CONFLICT DO NOTHING;
  
  -- Add to organization
  INSERT INTO organization_members (organization_id, user_id)
  VALUES (v_org_id, v_user_id)
  ON CONFLICT DO NOTHING;
  
  -- Insert case batch record
  INSERT INTO case_batches (
    id,
    organization_id,
    submitted_by,
    batch_name,
    batch_status
  ) VALUES (
    v_batch_id,
    v_org_id,
    v_user_id,
    'TEST Batch #1',
    'submitted'
  );
  
  -- Create 3 cases in this batch
  FOR i IN 1..3 LOOP
    INSERT INTO cases (
      case_number,
      debtor_name,
      debtor_email,
      debtor_address_line1,
      debtor_city,
      debtor_state,
      debtor_zip_code,
      original_judgment_amount,
      judgment_date,
      judgment_state,
      court_name,
      organization_id,
      creditor_id,
      batch_id,
      status,
      has_original_judgment_copy,
      previously_assigned,
      is_default_judgment
    ) VALUES (
      'TEST-TIER2-' || LPAD(i::TEXT, 3, '0'),
      'Debtor ' || i || ' - Batch Test',
      'debtor' || i || '@batch.test',
      i || '00 Batch St',
      'Grand Rapids',
      'MI',
      '49503',
      5000.00 + (i * 1000),
      '2024-02-' || LPAD(i::TEXT, 2, '0'),
      'MI',
      'Kent County Circuit Court',
      v_org_id,
      v_user_id,
      v_batch_id,
      'pending_review',
      true,
      false,
      false
    );
  END LOOP;
END $$;

-- =====================================================
-- TIER 3: MASTER AGREEMENT PARTNER
-- =====================================================

-- Create partner application in bulk_case_submissions
INSERT INTO bulk_case_submissions (
  full_name,
  email,
  phone,
  state,
  estimated_case_count,
  total_judgment_value,
  client_type,
  case_details,
  status,
  notes
) VALUES (
  'TEST - Master Agreement Partner Inc',
  'test-tier3@example.com',
  '555-0003',
  'MI',
  50,
  '500000',
  'law_firms',
  'Large law firm with recurring judgment recovery needs. Estimated 50+ cases per year across Michigan.',
  'new',
  'Master Agreement Partner Application - Test Data'
);

-- Note: Organization and master agreement will be created through /admin/partner-applications workflow

-- =====================================================
-- ADDITIONAL TEST DATA
-- =====================================================

-- Create test lead submissions
INSERT INTO leads (
  full_name,
  email,
  phone,
  state,
  judgment_amount,
  debtor_name,
  case_details,
  client_type,
  page_path,
  status
) VALUES 
(
  'Test Lead - Single Case',
  'lead-single@test.com',
  '555-2001',
  'MI',
  '12500',
  'Sample Debtor Alpha',
  'Looking to recover judgment from 2023',
  'small_business',
  '/submit-your-case',
  'new'
),
(
  'Test Lead - Bulk Cases',
  'lead-bulk@test.com',
  '555-2002',
  'IN',
  '75000',
  'Multiple debtors',
  'Have 15 judgments ready to assign',
  'landlords',
  '/bulk-case-submission',
  'new'
);

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Run these to verify seed data was created:

-- Check organizations
SELECT name, contact_email, contract_type, is_individual 
FROM organizations 
WHERE name LIKE '%TEST%'
ORDER BY name;

-- Check cases by tier
SELECT 
  c.case_number,
  c.debtor_name,
  c.status,
  c.batch_id IS NOT NULL as is_batch,
  o.name as organization
FROM cases c
JOIN organizations o ON o.id = c.organization_id
WHERE c.case_number LIKE 'TEST-%'
ORDER BY c.case_number;

-- Check bulk submission for partner
SELECT full_name, email, estimated_case_count, status, notes
FROM bulk_case_submissions
WHERE email LIKE '%test-tier3%';

-- Check leads
SELECT full_name, email, client_type, status
FROM leads
WHERE email LIKE '%@test.com'
ORDER BY created_at DESC;

-- =====================================================
-- CLEANUP SCRIPT (Run if needed)
-- =====================================================

/*
-- Delete all test data:
DELETE FROM cases WHERE case_number LIKE 'TEST-%';
DELETE FROM case_batches WHERE batch_name LIKE 'TEST%';
DELETE FROM bulk_case_submissions WHERE email LIKE '%test-tier%';
DELETE FROM leads WHERE email LIKE '%@test.com';
DELETE FROM organization_members WHERE organization_id IN (
  SELECT id FROM organizations WHERE name LIKE '%TEST%'
);
DELETE FROM user_roles WHERE user_id IN (
  SELECT id FROM profiles WHERE email LIKE '%test-tier%'
);
DELETE FROM profiles WHERE email LIKE '%test-tier%';
DELETE FROM organizations WHERE name LIKE '%TEST%';
*/
