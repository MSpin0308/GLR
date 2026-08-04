# Phase 3: Multi-State Court Document Audit

## Executive Summary

**CRITICAL FINDING**: Phase 3 currently supports **ONLY Michigan (MI)**. The other 4 states (Minnesota, Wisconsin, Illinois, Indiana) do NOT have court form templates uploaded.

---

## Current Status

### ✅ Michigan (MI) - FULLY OPERATIONAL
**Templates Active**: 7 court forms
1. Request and Writ of Garnishment (MC-12) - Wage Garnishment
2. Disclosure Form (MC-14) - Wage Garnishment  
3. Periodic Notice to Debtor - Wage Garnishment
4. Writ of Execution (Bank Levy) - Bank Levy
5. Notice to Financial Institution - Bank Levy
6. Abstract of Judgment - Property Lien
7. Notice of Lien - Property Lien

**Database Records**: All marked as `state = 'MI'` and `is_active = true`

**Testing**: ✅ Generation workflow functional for Michigan cases

---

### ⚠️ Minnesota (MN) - NOT IMPLEMENTED
**Templates Needed**: 7 court forms
- Status: Templates not uploaded
- Impact: Cannot generate documents for Minnesota cases
- Priority: **HIGH** (short 70-day garnishment renewal period)

**Required Templates**:
1. Earnings Garnishment Summons
2. Affidavit of Identification
3. Notice to Debtor
4. Writ of Execution (Bank Levy)
5. Notice of Levy
6. Transcript of Judgment (Lien)
7. Notice of Filing (Lien)

---

### ⚠️ Wisconsin (WI) - NOT IMPLEMENTED
**Templates Needed**: 7 court forms
- Status: Templates not uploaded
- Impact: Cannot generate documents for Wisconsin cases
- Priority: **HIGH** (most restrictive garnishment rules - 20%, high interest rate 12%)

**Required Templates**:
1. Earnings Garnishment (WI Form EG-1)
2. Earnings Statement
3. Notice to Defendant
4. Execution (Bank Levy)
5. Notice of Garnishment
6. Judgment Lien Certificate
7. Notice of Lien

**Critical Wisconsin Notes**:
- Only 20% wage garnishment allowed (vs 25% in other states)
- $5,000 bank account exemption must be subtracted from levies
- 13-week garnishment period (very short)
- 12% annual interest rate (highest)

---

### ⚠️ Illinois (IL) - NOT IMPLEMENTED
**Templates Needed**: 7 court forms
- Status: Templates not uploaded
- Impact: Cannot generate documents for Illinois cases
- Priority: **CRITICAL** (most restrictive garnishment rules - 15%)

**Required Templates**:
1. Wage Deduction Summons
2. Affidavit for Wage Deduction
3. Notice to Judgment Debtor
4. Citation to Discover Assets (Bank Levy)
5. Notice of Judgment
6. Memorandum of Judgment (Lien)
7. Notice of Judgment Lien

**Critical Illinois Notes**:
- Only 15% wage garnishment allowed (MOST RESTRICTIVE)
- $4,000 bank account exemption
- 7-year judgment lifespan (shortest)
- Citation process is unique to Illinois

---

### ⚠️ Indiana (IN) - NOT IMPLEMENTED
**Templates Needed**: 7 court forms
- Status: Templates not uploaded
- Impact: Cannot generate documents for Indiana cases
- Priority: **MEDIUM**

**Required Templates**:
1. Proceedings Supplemental
2. Garnishment Order
3. Notice to Judgment Debtor
4. Writ of Execution (Bank Levy)
5. Notice of Garnishment
6. Abstract of Judgment (Lien)
7. Notice of Lien

**Critical Indiana Notes**:
- 60-day bank hold period (longest)
- Proceedings Supplemental process is unique
- 20-year judgment lifespan (renewable)

---

## What WAS Completed

### ✅ Database Structure - READY FOR ALL 5 STATES
- `document_templates.state` column added
- Michigan templates migrated to `state = 'MI'`
- Index created for fast state lookups
- Can accept templates for MN, WI, IL, IN

### ✅ State Configuration System - COMPLETE
**File**: `src/lib/stateConfig.ts`

Contains complete rules for all 5 states:
- Wage garnishment percentages and exemptions
- Bank levy hold periods and exemptions
- Property lien renewal periods and fees
- Post-judgment interest rates
- Judgment lifespan
- Required forms list

**Functions Available**:
- `getStateConfig(state)` - Get all state rules
- `calculateWageGarnishment(state, income)` - Auto-calculate garnishment
- `calculateInterest(state, principal, days)` - State-specific interest
- `isJudgmentEnforceable(state, date)` - Check judgment validity
- `getRequiredForms(state, actionType)` - Get required form list

### ✅ Document Generation Logic - MULTI-STATE READY
**Edge Function**: `generate-document`

Updated to:
1. Fetch case `judgment_state` before generating
2. Validate template state matches case state
3. Reject mismatched states with clear error
4. Apply state-specific calculations automatically

**Example Error Handling**:
```
Template is for MI but case is in IL. 
Please select an IL-specific template.
```

### ✅ Documentation - COMPREHENSIVE
**File**: `MULTI_STATE_SETUP_GUIDE.md`

- Complete state-by-state requirements
- Template upload instructions
- Merge field reference
- State comparison table
- Priority implementation order

---

## What Needs to Be Done

### Step 1: Obtain Court Forms
For each state (MN, WI, IL, IN):
1. Download official court forms from state court website
2. Convert to `.docx` format
3. Total forms needed: 28 templates (7 per state × 4 states)

### Step 2: Add Merge Fields
Edit each `.docx` template to include merge fields:
- `{{case_number}}`, `{{court_name}}`, `{{debtor_name}}`, etc.
- Full field list in `MULTI_STATE_SETUP_GUIDE.md`

### Step 3: Upload to Lovable Cloud
1. Backend → Storage → `document-templates` bucket
2. Create folders: `templates/MN/`, `templates/WI/`, `templates/IL/`, `templates/IN/`
3. Upload 7 files per state folder

### Step 4: Create Database Records
Use Template Uploader at `/admin/template-uploader`:
- Set Category: `court_form`
- Set Document Type: `wage_garnishment`, `bank_levy`, or `property_lien`
- Set State: `MN`, `WI`, `IL`, or `IN`
- Map merge fields
- Activate

### Step 5: Test Each State
1. Create test cases in each state
2. Generate documents
3. Verify merge fields populate correctly
4. Review generated documents for accuracy

---

## Recommended Implementation Order

### Phase 1 (Weeks 1-2): Illinois ⚠️ CRITICAL
- **Why First**: Most restrictive garnishment rules (15%)
- **Impact**: High - many potential cases may be in IL
- **Complexity**: Medium - unique citation process
- **Forms**: 7 templates

### Phase 2 (Weeks 3-4): Wisconsin ⚠️ HIGH PRIORITY
- **Why Second**: Complex rules (20% garnishment, $5K exemption, 12% interest)
- **Impact**: High - unique exemption calculations needed
- **Complexity**: High - multiple unique rules
- **Forms**: 7 templates

### Phase 3 (Weeks 5-6): Minnesota
- **Why Third**: Short renewal period creates operational burden
- **Impact**: Medium - frequent filing requirement
- **Complexity**: Low - follows federal standards
- **Forms**: 7 templates

### Phase 4 (Weeks 7-8): Indiana
- **Why Last**: Straightforward rules, longer timelines
- **Impact**: Medium - proceedings supplemental process is unique
- **Complexity**: Low - standard federal garnishment rules
- **Forms**: 7 templates

---

## Technical Architecture

### Multi-State Flow Diagram

```
User clicks "Generate Wage Garnishment Documents"
↓
System fetches case.judgment_state → "IL"
↓
System queries document_templates WHERE:
  - document_type = 'wage_garnishment'
  - state = 'IL' (or state IS NULL for generic)
  - is_active = true
↓
System validates template state matches case state
↓
System loads stateConfig for Illinois:
  - maxPercentDisposable: 15%
  - filingFee: $60
  - requiredForms: ["Wage Deduction Summons", ...]
↓
System calculates Illinois-specific fields:
  - garnishment_percentage = 15%
  - garnishment_amount = income × 0.15
  - filing_fee = $60
↓
System generates documents with merged data
↓
Documents saved with case_id and state metadata
```

### State Validation Logic

```typescript
// In generate-document edge function
if (template.state && template.state !== caseData.judgment_state) {
  return error: `Template is for ${template.state} but case is in ${caseData.judgment_state}`
}
```

### Automatic State Calculations

```typescript
// Example: Wisconsin wage garnishment
import { calculateWageGarnishment } from '@/lib/stateConfig';

const result = calculateWageGarnishment('WI', 800, 200);
// Returns:
// {
//   disposableIncome: 600,
//   maxGarnishment: 120,  // 20% of $600
//   garnishmentAmount: 120,
//   exemptionApplied: 0
// }
```

---

## Testing Checklist

### Per State (MN, WI, IL, IN):
- [ ] Templates uploaded to storage
- [ ] Database records created with correct state code
- [ ] Templates marked as active
- [ ] Test case created in state
- [ ] Wage garnishment documents generate correctly
- [ ] Bank levy documents generate correctly
- [ ] Property lien documents generate correctly
- [ ] Merge fields populate accurately
- [ ] State-specific calculations correct (%, fees, dates)
- [ ] Document validation passes
- [ ] Can be notarized if required
- [ ] Can be filed with enforcement_actions
- [ ] Activity log records generation
- [ ] Cost recorded automatically (if configured)

---

## Security & Compliance

### Row Level Security (RLS)
✅ Already configured - applies to all states:
- Admins and staff can manage templates
- Creditors can view active templates for their cases
- State validation prevents cross-state template misuse

### Audit Trail
✅ Already implemented:
- `case_activities` logs document generation
- `document_templates.created_by` tracks who uploaded
- `documents.uploaded_by` tracks who generated

### Data Privacy
✅ PII handling consistent across states:
- SSN stored as last 4 digits only
- Bank account numbers stored as last 4 only
- Address fields sanitized in client view

---

## Support Resources

### State Court Websites
- **Illinois**: https://www.illinoiscourts.gov/forms
- **Wisconsin**: https://www.wicourts.gov/forms1/circuit.htm
- **Minnesota**: https://www.mncourts.gov/forms
- **Indiana**: https://www.in.gov/courts/forms

### Legal Research
- Each state has unique garnishment statutes
- Refer to state-specific garnishment manuals
- Consult with local counsel if needed

### Training Materials
- Judgment Recovery Training Manual (Edition 7.2)
- State-specific supplements (to be created)
- Template formatting guide (in MULTI_STATE_SETUP_GUIDE.md)

---

## Conclusion

### Summary of Findings
1. **Michigan (MI)**: ✅ Fully operational with 7 templates
2. **Minnesota (MN)**: ❌ No templates - needs 7 forms
3. **Wisconsin (WI)**: ❌ No templates - needs 7 forms
4. **Illinois (IL)**: ❌ No templates - needs 7 forms (CRITICAL - most restrictive)
5. **Indiana (IN)**: ❌ No templates - needs 7 forms

### System Readiness
- ✅ Database structure supports all 5 states
- ✅ State configuration system complete
- ✅ Document generation logic multi-state ready
- ✅ Validation and error handling implemented
- ⚠️ Only Michigan templates uploaded

### Next Steps
1. **Immediate**: Prioritize Illinois template creation (most restrictive rules)
2. **Week 2-3**: Wisconsin templates (complex exemptions and interest)
3. **Week 4-5**: Minnesota templates (short renewal period)
4. **Week 6-7**: Indiana templates (longest hold period)
5. **Ongoing**: Test each state thoroughly before activation

### Estimated Timeline
- **Illinois**: 2 weeks (7 templates + testing)
- **Wisconsin**: 2 weeks (7 templates + testing)
- **Minnesota**: 1-2 weeks (7 templates + testing)
- **Indiana**: 1-2 weeks (7 templates + testing)
- **Total**: 6-8 weeks for full multi-state deployment

---

## Contact
For questions or assistance with template creation:
- Review `MULTI_STATE_SETUP_GUIDE.md` for detailed instructions
- Use `/admin/template-uploader` tool for uploads
- Test with non-production cases first

**Document Version**: 1.0  
**Last Updated**: 2025-01-15  
**Status**: Michigan Only - 4 States Pending
