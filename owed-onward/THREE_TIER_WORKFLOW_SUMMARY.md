# Three-Tier Contract Workflow Summary

## TIER 1: Single Judgment Creditor (Standard Contract)

### Initial Submission → First Contract
```
User Action: Submit single case via /submit-your-case OR /creditor/new-case
   ↓
Admin Action: Review case in /admin/intake-org/:orgId/:caseId
   ↓
Admin Selects: Contingency OR Outright
   ↓
System Checks:
   - organization.contract_type = 'standard' (default)
   - case.batch_id = NULL (single case)
   - No existing signed contracts
   ↓
System Generates:
   - "Purchase of Judgement Agreement" (if contingency)
   - "Purchase Judgment Outright" (if outright)
   ↓
Case Status: pending_review → contract_pending
   ↓
User Action: Sign contract at /creditor/contract-signing
   ↓
Case Status: contract_pending → contract_signed
   ↓
Admin Action: Verify & activate at /admin/case-activation
   ↓
Case Status: contract_signed → active
   ↓
Enforcement: Asset discovery, garnishments, levies, payments
```

### Adding More Cases → Amendment
```
User Action: Submit another single case
   ↓
Admin Action: Review & approve
   ↓
System Checks:
   - organization.contract_type = 'standard'
   - case.batch_id = NULL
   - Existing signed contract FOUND
   ↓
System Generates:
   - "Amendment to Multi-Judgment Purchase & Assignment" (contingency)
   - "Amendment to Multi-Judgment Purchase Agreement" (outright)
   - Note: Same templates used for single cases - they work for both!
   ↓
Amendment references: parent_contract_id
   ↓
User signs amendment → New case added to portfolio
```

**Commission:** Standard tier-based from pricing_plans table

---

## TIER 2: Multiple Judgment Creditor (Batch Contract)

### Initial Batch → First Contract
```
User Action: Submit batch via /bulk-case-submission OR /creditor/batch-submission
   ↓
System Creates: All cases with same batch_id
   ↓
Admin Action: Review batch in /admin/intake-org/:orgId/:caseId
   ↓
Admin Selects: Contingency OR Outright
   ↓
System Checks:
   - organization.contract_type = 'standard'
   - case.batch_id = EXISTS (multiple cases)
   - No existing signed contracts
   ↓
System Generates:
   - "Multi-Judgment Purchase & Assignment (Installment)" (contingency)
   - "Multi-Judgment Purchase Agreement (Outright)" (outright)
   ↓
Contract Contains: ALL case IDs in related_case_ids
   ↓
User signs → ALL cases in batch → active
```

### Adding More Batches → Amendment
```
User Action: Submit another batch
   ↓
Admin Action: Review & approve
   ↓
System Checks:
   - organization.contract_type = 'standard'
   - case.batch_id = EXISTS
   - Existing signed contract FOUND
   ↓
System Generates:
   - "Amendment to Multi-Judgment Purchase & Assignment"
   - "Amendment to Multi-Judgment Purchase Agreement"
   ↓
Amendment contains: New batch case IDs, references parent contract
   ↓
User signs amendment → New batch added
```

**Commission:** Standard tier-based from pricing_plans table

---

## TIER 3: Master Agreement Partner (Schedule A Add-Ons)

### Partner Onboarding → Master Agreement
```
User Action: Apply via /become-a-partner
   ↓
System Creates: Entry in bulk_case_submissions with 'Master Agreement' note
   ↓
Admin Action: Review in /admin/partner-applications
   ↓
Admin Configures:
   - Assignment Type: Contingency OR Outright
   - Commission Override: Custom % (optional)
   - Admin Notes: Special terms
   ↓
System Creates Organization:
   - contract_type = 'master_agreement'
   - commission_override = custom % (if set)
   ↓
System Generates:
   - "Master Assignment Agreement (Contingency)"
   - "Master Outright Purchase Agreement" (outright)
   ↓
System Links: master_agreement_document_id to organization
   ↓
System Sends: Invitation email to create account
   ↓
User Action: Sign master agreement
   ↓
Organization Status: pending → active
   ↓
Partner can now submit batches
```

### Submitting Cases → Schedule A (No Amendments!)
```
User Action: Submit batch via /creditor/batch-submission
   ↓
System Creates: Cases with batch_id
   ↓
Admin Action: Review batch
   ↓
System Checks:
   - organization.contract_type = 'master_agreement'
   - Master agreement signed? YES
   ↓
System Generates:
   - "Schedule A Add-On Template"
   ↓
Schedule A Contains:
   - Case IDs for THIS batch
   - parent_contract_id = master_agreement_document_id
   - References: Master agreement terms
   ↓
User signs Schedule A → Batch cases → active
   ↓
Next batch → Generate NEW Schedule A (no amendment needed)
```

**Commission:**
- Uses organization.commission_override (if set)
- Falls back to standard tier pricing
- Calculated by calculate-commission edge function

---

## Commission Calculation Logic

```javascript
// Edge function: calculate-commission/:organizationId

// Step 1: Check for override
const org = await getOrganization(organizationId);
if (org.commission_override !== null) {
  return { commission_rate: org.commission_override };
}

// Step 2: Calculate tier-based
const totalCases = await countActiveCase(organizationId);
const tier = await getPricingTier(totalCases);
return { commission_rate: tier.share_percent };
```

**How Commission Works:**
- **Contingency**: JRS keeps `commission_rate%`, creditor gets remainder
- **Outright**: JRS pays `purchase_amount` upfront, keeps 100% of collections

---

## Status Flow (All Tiers)

```
pending_review
   ↓ (admin approves, generates contract)
contract_pending
   ↓ (creditor signs contract)
contract_signed
   ↓ (admin verifies & activates)
active
   ↓ (enforcement actions)
   ↓ (payments received)
settled (fully paid)
```

---

## Key Decision Points

### IntakeCaseReview.tsx Logic
```typescript
const contractType = organization.contract_type || 'standard';
const isBatch = !!case.batch_id;
const hasExisting = existingContracts.length > 0;

if (contractType === 'master_agreement') {
  return 'Schedule A Add-On Template';
  
} else if (isBatch) {
  if (!hasExisting) {
    return 'Multi-Judgment Initial Contract';
  } else {
    return 'Multi-Judgment Amendment';
  }
  
} else {
  if (!hasExisting) {
    return 'Single Initial Contract';
  } else {
    return 'Single Amendment';
  }
}
```

---

## Quick Reference: Who Gets What Contract?

| Organization Type | Submission Type | Existing Contract? | Contract Generated |
|------------------|-----------------|-------------------|-------------------|
| Standard | Single Case | No | Purchase Agreement (Single) |
| Standard | Single Case | Yes | Amendment (Single) |
| Standard | Batch | No | Multi-Judgment Purchase Agreement |
| Standard | Batch | Yes | Multi-Judgment Amendment |
| Master Agreement | Batch | No (must have master) | Schedule A Add-On |
| Master Agreement | Batch | Master signed | Schedule A Add-On |

---

## Admin Pages & Routes

1. **Case Review:** `/admin/intake-org/:orgId/:caseId` - Approve cases, generate contracts
2. **Partner Applications:** `/admin/partner-applications` - Review & approve master agreement partners
3. **Contract Review:** `/admin/contract-review` - Send contracts for signature
4. **Case Activation:** `/admin/case-activation` - Verify signatures, activate cases
5. **Asset Discovery:** `/admin/asset-discovery` - Record debtor assets
6. **Enforcement Dashboard:** `/admin/enforcement-dashboard` - Manage enforcement actions
7. **Cost Analysis:** `/admin/cost-analysis` - Track enforcement costs
8. **Manual Payment:** `/admin/manual-payment` - Record collections
9. **Payouts Admin:** `/admin/payouts-admin` - Generate creditor payouts

---

## Templates Checklist ✅

- [x] Purchase of Judgement Agreement (Single - Contingency)
- [x] Purchase Judgment Outright (Single - Outright)
- [x] Multi-Judgment Purchase & Assignment (Installment)
- [x] Multi-Judgment Purchase Agreement (Outright)
- [x] Amendment to Multi-Judgment Purchase & Assignment (used for single cases too)
- [x] Amendment to Multi-Judgment Purchase Agreement (used for single cases too)
- [x] Master Assignment Agreement (Contingency)
- [x] Master Outright Purchase Agreement
- [x] Schedule A Add-On Template
- [x] Acknowledgment of Assignment

**Note:** Multi-judgment amendment templates are used for both single and batch cases - no separate single-case amendments needed.

---

## Testing Checklist

### Tier 1 Testing
- [ ] Submit single case, verify "Purchase of Judgement Agreement" generated
- [ ] Sign contract, verify status changes
- [ ] Submit second single case, verify "Amendment (Single)" generated
- [ ] Verify commission calculated from tier pricing

### Tier 2 Testing
- [ ] Submit batch, verify "Multi-Judgment Purchase Agreement" generated
- [ ] Sign contract, verify ALL batch cases activated
- [ ] Submit second batch, verify "Multi-Judgment Amendment" generated
- [ ] Verify commission calculated from tier pricing

### Tier 3 Testing
- [ ] Apply via /become-a-partner
- [ ] Admin approves in /admin/partner-applications with custom commission
- [ ] Verify organization.contract_type = 'master_agreement'
- [ ] Verify master agreement generated
- [ ] Sign master agreement
- [ ] Submit batch, verify "Schedule A" generated (not amendment)
- [ ] Submit second batch, verify another "Schedule A" generated
- [ ] Verify commission uses organization.commission_override

---

## System Complete ✅

All three tiers implemented with full contract generation logic, amendments, Master Agreement support, and commission calculation.
