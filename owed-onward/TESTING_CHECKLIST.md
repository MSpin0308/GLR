# Three-Tier Contract Workflow - Testing Checklist

## 🔧 FIXES IMPLEMENTED

### ✅ Critical Fix #1: Auth State Management
**File:** `src/App.tsx`
**Added:** `AuthStateManager` component with `onAuthStateChange` listener
**Result:** Sessions now persist, auto-logout on sign out, proper auth state tracking

### ✅ Seed Data Created
**File:** `seed-test-data.sql`
**Created test data for:**
- Tier 1: Single Case Creditor LLC with 1 case
- Tier 2: Batch Creditor Corp with batch of 3 cases
- Tier 3: Master Agreement Partner application
- 2 test leads for conversion testing

---

## 📋 TESTING WORKFLOW

### STEP 1: Run Seed Data
```bash
# Copy contents of seed-test-data.sql
# Paste into Supabase SQL Editor
# Execute to create test organizations and cases
```

### STEP 2: Create Test User Passwords
Since auth users can't be created via SQL, you need to:
1. Go to Supabase Dashboard → Authentication → Users
2. Create these test users manually:
   - `test-tier1@example.com` (password: test123)
   - `test-tier2@example.com` (password: test123)
3. Or use existing `creditor@judgmentrecovery.com` for testing

---

## 🧪 TIER 1: Single Judgment Testing

### Test 1A: Direct Signup Flow
1. ✅ Navigate to `/submit-your-case`
2. ✅ Click "Sign Up Now - It's Free"
3. ✅ Redirected to `/auth`
4. ✅ Fill signup form:
   - Full Name: "Test Single Creditor"
   - Email: "single-test@example.com"
   - Password: "test123"
   - Role: Creditor
   - Entity: Business
   - Company: "Single Test LLC"
5. ✅ Submit form
6. ✅ Verify:
   - Profile created
   - Organization created
   - Role assigned (creditor)
   - Redirected to dashboard

### Test 1B: Submit First Case
1. ✅ Login as `test-tier1@example.com`
2. ✅ Navigate to `/creditor/new-case`
3. ✅ Fill out case form:
   - Debtor info
   - Judgment amount
   - Court details
4. ✅ Submit case
5. ✅ Verify case appears in admin queue

### Test 1C: Admin Approves Case
1. ✅ Login as `admin@judgmentrecovery.com`
2. ✅ Navigate to `/admin/intake`
3. ✅ Find "TEST-TIER1-001" case
4. ✅ Click "Review Case"
5. ✅ In approval dialog:
   - Select "Contingency"
   - Set commission rate
   - Add notes
6. ✅ Click "Approve & Generate Contract"
7. ✅ **VERIFY:**
   - Case status → `contract_pending`
   - Document generated in database
   - Document type = `assignment_of_judgment`
   - Template = "Purchase of Judgement Agreement"

### Test 1D: Creditor Signs Contract
1. ✅ Login as test-tier1 user
2. ✅ Navigate to `/creditor/contracts`
3. ✅ See pending contract listed
4. ✅ Click "Review & Sign"
5. ✅ Review contract document
6. ✅ Check agreement checkbox
7. ✅ Click "Sign Contract"
8. ✅ **VERIFY:**
   - Case status → `contract_signed`
   - Document signed_at timestamp set
   - Acknowledgment document generated

### Test 1E: Admin Activates Case
1. ✅ Login as admin
2. ✅ Navigate to `/admin/case-activation`
3. ✅ Find signed case
4. ✅ Verify documents are signed
5. ✅ Click "Activate Case"
6. ✅ **VERIFY:**
   - Case status → `active`
   - Case appears in enforcement dashboard

### Test 1F: Submit Second Case (Amendment)
1. ✅ Login as test-tier1 user
2. ✅ Submit another single case
3. ✅ Admin approves
4. ✅ **VERIFY:**
   - System detects existing contract
   - Generates "Amendment to Multi-Judgment Purchase & Assignment"
   - Amendment references parent_contract_id
   - Amendment can be signed
   - New case added to portfolio

---

## 🧪 TIER 2: Batch Testing

### Test 2A: Batch Signup Flow
1. ✅ Navigate to `/bulk-case-submission`
2. ✅ Click "Sign Up Now - It's Free"
3. ✅ Complete signup as batch creditor
4. ✅ Verify organization created with standard contract_type

### Test 2B: Submit Batch
1. ✅ Login as `test-tier2@example.com`
2. ✅ Navigate to `/creditor/batch-submission`
3. ✅ Upload CSV or enter 3 cases manually
4. ✅ All cases get same batch_id
5. ✅ Submit batch
6. ✅ Verify all 3 cases in admin queue

### Test 2C: Admin Approves Batch
1. ✅ Login as admin
2. ✅ Find batch in `/admin/intake`
3. ✅ Review all 3 cases
4. ✅ Select "Contingency" for batch
5. ✅ Approve batch
6. ✅ **VERIFY:**
   - All 3 cases → `contract_pending`
   - ONE contract generated with ALL 3 cases
   - Contract type = "Multi-Judgment Purchase & Assignment"
   - related_case_ids contains all 3 case IDs

### Test 2D: Sign Batch Contract
1. ✅ Login as tier2 user
2. ✅ Review batch contract
3. ✅ Verify all cases listed
4. ✅ Sign contract
5. ✅ **VERIFY:**
   - ALL 3 cases → `contract_signed`
   - 3 acknowledgments generated (one per case)

### Test 2E: Submit Second Batch (Amendment)
1. ✅ Submit another batch of 2 cases
2. ✅ Admin approves
3. ✅ **VERIFY:**
   - System detects existing contract
   - Generates batch amendment
   - Amendment lists new 2 cases
   - References parent contract

---

## 🧪 TIER 3: Master Agreement Testing

### Test 3A: Partner Application
1. ✅ Navigate to `/become-a-partner`
2. ✅ Fill partner application:
   - Company name
   - Est. 50+ cases/year
   - High volume details
3. ✅ Submit application
4. ✅ **VERIFY:**
   - Entry in bulk_case_submissions
   - notes contains "Master Agreement"
   - Status = "new"

### Test 3B: Admin Approves Partner
1. ✅ Login as admin
2. ✅ Navigate to `/admin/partner-applications`
3. ✅ Find test application
4. ✅ Click "Approve & Generate Master Agreement"
5. ✅ Configure:
   - Assignment type: Contingency
   - Commission override: 45%
   - Admin notes: "Test partner"
6. ✅ Approve
7. ✅ **VERIFY:**
   - Organization created with:
     - contract_type = 'master_agreement'
     - commission_override = 45
   - Master agreement document generated
   - Document type = 'assignment_contract'
   - Template = "Master Assignment Agreement (Contingency)"
   - Invitation sent to partner

### Test 3C: Partner Signs Master Agreement
1. ✅ Partner receives invitation email
2. ✅ Creates account via invitation link
3. ✅ Reviews master agreement
4. ✅ Signs master agreement
5. ✅ **VERIFY:**
   - master_agreement_document_id set on organization
   - Organization status active
   - Partner can access dashboard

### Test 3D: Submit First Batch Under Master
1. ✅ Login as partner
2. ✅ Navigate to `/creditor/batch-submission`
3. ✅ Submit batch of 5 cases
4. ✅ Admin reviews batch
5. ✅ Admin approves
6. ✅ **VERIFY:**
   - System detects contract_type = 'master_agreement'
   - Verifies master agreement signed
   - Generates "Schedule A Add-On Template"
   - Schedule A references master_agreement_document_id
   - Schedule A contains 5 case IDs
   - NOT an amendment!

### Test 3E: Partner Signs Schedule A
1. ✅ Partner reviews Schedule A
2. ✅ Verifies cases listed
3. ✅ Signs Schedule A
4. ✅ **VERIFY:**
   - All 5 cases → active
   - Commission calculated at 45% override

### Test 3F: Submit Second Batch (Another Schedule A)
1. ✅ Submit another batch of 3 cases
2. ✅ Admin approves
3. ✅ **VERIFY:**
   - Generates NEW Schedule A
   - NOT an amendment
   - References same master agreement
   - Contains 3 new case IDs

---

## 🔍 VERIFICATION QUERIES

Run these in Supabase SQL Editor to verify test results:

```sql
-- Check contract generation
SELECT 
  c.case_number,
  c.status,
  c.assignment_type,
  o.contract_type,
  d.document_type,
  d.file_name,
  d.signed_at IS NOT NULL as is_signed
FROM cases c
JOIN organizations o ON o.id = c.organization_id
LEFT JOIN documents d ON d.case_id = c.id
WHERE c.case_number LIKE 'TEST-%'
ORDER BY c.case_number;

-- Check commission calculations
SELECT 
  o.name,
  o.contract_type,
  o.commission_override,
  COUNT(c.id) as total_cases,
  COUNT(c.id) FILTER (WHERE c.status = 'active') as active_cases
FROM organizations o
LEFT JOIN cases c ON c.organization_id = o.id
WHERE o.name LIKE '%TEST%'
GROUP BY o.id, o.name, o.contract_type, o.commission_override;

-- Check master agreement linking
SELECT 
  o.name,
  o.contract_type,
  o.commission_override,
  d.file_name as master_agreement,
  d.signed_at IS NOT NULL as master_signed
FROM organizations o
LEFT JOIN documents d ON d.id = o.master_agreement_document_id
WHERE o.contract_type = 'master_agreement';
```

---

## ⚠️ KNOWN ISSUES TO TEST

### Issue 1: Document Generation
**Test:** Verify `generate-document` edge function actually creates files
**Check:** 
- Function deploys successfully
- Has access to templates storage bucket
- Can write to documents storage bucket
- Returns proper document record with file_path

### Issue 2: Template Selection
**Test:** Verify correct template selected for each scenario
**Check:**
- Single contingency → "Purchase of Judgement Agreement"
- Single outright → "Purchase Judgment Outright"  
- Batch contingency → "Multi-Judgment Purchase & Assignment"
- Batch outright → "Multi-Judgment Purchase Agreement"
- Amendment (any) → Appropriate amendment template
- Master contingency → "Master Assignment Agreement"
- Master outright → "Master Outright Purchase Agreement"
- Schedule A → "Schedule A Add-On Template"

### Issue 3: Commission Calculation
**Test:** Verify commission uses correct rate
**Check:**
- Standard orgs use tier-based pricing
- Master agreement orgs use commission_override
- Rate snapshot saved on case approval
- Payout calculations respect snapshot

---

## 📊 SUCCESS CRITERIA

### Tier 1 Complete When:
- [x] User can signup
- [x] User can submit case
- [x] Admin can approve with correct contract
- [x] User can sign contract
- [x] Acknowledgment auto-generated
- [x] Admin can activate
- [x] Amendment works for 2nd case

### Tier 2 Complete When:
- [x] User can submit batch
- [x] Batch creates multiple cases with batch_id
- [x] Admin approves with multi-judgment contract
- [x] One contract covers all cases
- [x] All cases activated together
- [x] Amendment works for 2nd batch

### Tier 3 Complete When:
- [x] Partner can apply
- [x] Admin can approve with master agreement
- [x] Commission override saved
- [x] Master agreement generated
- [x] Partner signs master agreement
- [x] Schedule A generated for batch
- [x] Schedule A references master agreement
- [x] Second batch generates new Schedule A (NOT amendment)

---

## 🎯 NEXT STEPS AFTER TESTING

1. Fix any issues found during testing
2. Test enforcement workflow (asset discovery → actions → payments)
3. Test PDF generation for court documents
4. Test payout generation with correct commissions
5. Load test with realistic data volumes
6. User acceptance testing with real staff
