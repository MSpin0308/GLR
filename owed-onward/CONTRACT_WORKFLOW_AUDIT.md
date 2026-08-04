# Contract Workflow System Audit & Implementation Plan

## Current State Analysis

### ✅ Templates Uploaded (Confirmed in Database)
1. **Single Judgment Contracts**
   - `Purchase of Judgement Agreement` (contingency) ✅
   - `Purchase Judgment Outright` (outright) ✅

2. **Multiple Judgment Contracts**
   - `Multi-Judgment Purchase & Assignment (Installment)` (contingency) ✅
   - `Multi-Judgment Purchase Agreement (Outright)` (outright) ✅

3. **Amendment Contracts**
   - `Amendment to Multi-Judgment Purchase & Assignment` (contingency) ✅
   - `Amendment to Multi-Judgment Purchase Agreement` (outright) ✅

4. **Master Agreement Contracts**
   - `Master Assignment Agreement (Contingency)` ✅
   - `Master Outright Purchase Agreement` ✅
   - `Schedule A Add-On Template` ✅

### ❌ Missing Implementation

#### 1. IntakeCaseReview.tsx Contract Logic (CRITICAL)
**Current State**: Only generates single contracts, ignores:
- Organization contract_type
- Case batch_id
- Existing contracts (no amendment logic)

**Needed Logic**:
```typescript
// Decision tree:
IF organization.contract_type === 'master_agreement':
  - Check if master agreement is signed
  - If NOT signed: Generate master agreement (contingency OR outright)
  - If signed: Generate Schedule A for this batch
  
ELSE IF case.batch_id IS NOT NULL:
  - Multiple judgment submission
  - Check if organization has ANY signed contract
  - If NO existing contract:
    - Generate Multi-Judgment contract (contingency OR outright)
  - If existing contract:
    - Generate Amendment (contingency OR outright)
    
ELSE (Single case):
  - Check if organization has ANY signed contract
  - If NO existing contract:
    - Generate Single contract (contingency OR outright)
  - If existing contract:
    - Generate Amendment (need single amendment templates!)
```

#### 2. Missing Amendment Templates for Single Cases
- ❌ "Amendment to Purchase Agreement (Single - Contingency)"
- ❌ "Amendment to Purchase Agreement (Single - Outright)"

#### 3. Master Agreement Partner Workflow
- ✅ `/become-a-partner` page created
- ✅ Inserts into `bulk_case_submissions` with master agreement flag
- ❌ No admin review page for partner applications
- ❌ No logic to set `organization.contract_type = 'master_agreement'`
- ❌ No master agreement generation workflow

#### 4. Batch Submission Workflow
- ✅ `/creditor/batch-submission` page exists
- ✅ Creates batch records
- ❌ Contract generation doesn't detect batch_id
- ❌ No Schedule A generation for master agreement orgs

#### 5. Commission Structure
- ✅ `calculate-commission` edge function exists
- ❌ No verification that it respects:
  - Master agreement commission overrides
  - Outright purchase vs contingency differences

---

## Three-Tier Workflow Documentation

### TIER 1: Single Judgment Creditor

#### Entry Points:
1. `/submit-your-case` → Sign up → `/creditor/new-case`
2. `/submit-your-case` → Request evaluation → Admin converts lead

#### Contract Flow:
```
User submits single case
  ↓
Admin reviews in IntakeCaseReview
  ↓
Admin chooses: Contingency OR Outright
  ↓
System checks: Does org have ANY signed contract?
  ↓
NO existing contract:
  → Generate "Purchase of Judgement Agreement" (contingency)
  → Generate "Purchase Judgment Outright" (outright)
  ↓
Contract sent for signature
  ↓
After signing: Generate Acknowledgment of Assignment
  ↓
Case status: contract_signed → active
```

#### Adding More Cases Later:
```
User submits another single case
  ↓
Admin approves
  ↓
System checks: Existing signed contract?
  ↓
YES existing contract:
  → Generate "Amendment to Purchase Agreement (Single)"
  → Amendment references original contract
  ↓
Amendment sent for signature
  ↓
New case added to portfolio
```

---

### TIER 2: Multiple Judgment Creditor

#### Entry Points:
1. `/bulk-case-submission` → Sign up → `/creditor/batch-submission`
2. `/bulk-case-submission` → Request review → Admin converts lead

#### Contract Flow:
```
User submits batch of cases
  ↓
All cases created with same batch_id
  ↓
Admin reviews batch in IntakeQueue
  ↓
Admin approves batch (selects Contingency OR Outright)
  ↓
System detects batch_id → Multiple judgment workflow
  ↓
System checks: Does org have ANY signed contract?
  ↓
NO existing contract:
  → Generate "Multi-Judgment Purchase & Assignment (Installment)"
  → OR "Multi-Judgment Purchase Agreement (Outright)"
  → Contract lists ALL cases in batch
  ↓
Contract sent for signature
  ↓
After signing: Generate Acknowledgment for batch
  ↓
All cases: contract_signed → active
```

#### Adding More Batches Later:
```
User submits another batch
  ↓
Admin approves
  ↓
System checks: Existing signed contract?
  ↓
YES existing contract:
  → Generate "Amendment to Multi-Judgment Purchase & Assignment"
  → Amendment lists new batch of cases
  ↓
Amendment sent for signature
  ↓
New batch added to portfolio
```

---

### TIER 3: Master Agreement Partner

#### Entry Point:
1. `/become-a-partner` → Application submitted

#### Master Agreement Setup Flow:
```
User fills partner application form
  ↓
Stored in bulk_case_submissions with master_agreement flag
  ↓
Admin reviews in PartnerApplications queue
  ↓
Admin approves application
  ↓
Admin selects: Contingency OR Outright
  ↓
System creates organization with:
  - contract_type = 'master_agreement'
  - commission_override (if applicable)
  ↓
Generate master agreement:
  → "Master Assignment Agreement (Contingency)"
  → OR "Master Outright Purchase Agreement"
  ↓
Master agreement sent for signature
  ↓
After signing: Organization status = 'active'
  ↓
User can now submit batches via /creditor/batch-submission
```

#### Submitting Cases Under Master Agreement:
```
User submits batch via /creditor/batch-submission
  ↓
All cases created with batch_id
  ↓
Admin reviews batch
  ↓
System detects: organization.contract_type = 'master_agreement'
  ↓
System checks: Master agreement signed?
  ↓
YES, master agreement exists:
  → Generate "Schedule A Add-On Template"
  → Schedule A lists cases in THIS batch
  → References master agreement document_id
  ↓
Schedule A sent for signature
  ↓
After signing: Batch cases → active
  ↓
NO new master agreement needed
  ↓
Next batch: Generate another Schedule A
```

#### Key Difference:
- **Master Agreement**: Signed ONCE at beginning
- **Schedule A**: Signed for EACH batch submission
- **No amendments needed**: Schedule A replaces amendment workflow

---

## Commission Structure Integration

### Tier 1 & 2: Standard Pricing
```sql
-- Uses pricing_plans table with tier-based commission
SELECT share_percent 
FROM pricing_plans 
WHERE tier_min <= (org_total_cases) 
  AND tier_max >= (org_total_cases)
  AND is_active = true
ORDER BY effective_date DESC
LIMIT 1;
```

### Tier 3: Master Agreement Pricing
```sql
-- Uses organization.commission_override if set
SELECT COALESCE(
  organizations.commission_override,  -- Master agreement override
  pricing_plans.share_percent         -- Fallback to standard tier
) as commission_rate
FROM organizations
LEFT JOIN pricing_plans ON ...
WHERE organizations.id = ?
```

### Outright Purchase Commission
- **Contingency**: JRS gets `commission_rate%` of collections
- **Outright**: JRS gets `purchase_amount` upfront, keeps 100% of collections

---

## Implementation Checklist

### Phase 1: Fix IntakeCaseReview.tsx ⚠️ CRITICAL
- [ ] Add organization.contract_type check
- [ ] Add batch_id detection
- [ ] Add existing contract check
- [ ] Implement full decision tree for all 3 tiers
- [ ] Add admin UI for master agreement approval

### Phase 2: Create Missing Templates
- [ ] Upload "Amendment to Purchase Agreement (Single - Contingency)"
- [ ] Upload "Amendment to Purchase Agreement (Single - Outright)"

### Phase 3: Master Agreement Workflow
- [ ] Create `/admin/partner-applications` page
- [ ] Add approve/reject logic that sets contract_type
- [ ] Connect to master agreement generation

### Phase 4: Schedule A Generation
- [ ] Add Schedule A logic to IntakeCaseReview
- [ ] Ensure Schedule A references master agreement
- [ ] Test Schedule A workflow end-to-end

### Phase 5: Commission Verification
- [ ] Verify calculate-commission respects commission_override
- [ ] Add commission display in contract generation UI
- [ ] Test all 3 tiers with different commission structures

### Phase 6: Testing
- [ ] Test Tier 1: Single case → Amendment
- [ ] Test Tier 2: Batch → Amendment
- [ ] Test Tier 3: Master agreement → Schedule A → Schedule A
- [ ] Test commission calculations for all scenarios

---

## Next Steps
1. Implement IntakeCaseReview.tsx contract logic (HIGHEST PRIORITY)
2. Create single-case amendment templates
3. Build partner application review workflow
4. Test all three tiers end-to-end
