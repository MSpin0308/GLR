# Multi-State Court Document Setup Guide

## Current Status

### ✅ IMPLEMENTED
- **Michigan (MI)**: 7 court form templates active
- Database structure supports all 5 states
- State-specific configuration system (`src/lib/stateConfig.ts`)
- Document generation logic validates state matching

### ⚠️ PENDING
- **Minnesota (MN)**: Templates need to be uploaded
- **Wisconsin (WI)**: Templates need to be uploaded  
- **Illinois (IL)**: Templates need to be uploaded
- **Indiana (IN)**: Templates need to be uploaded

---

## State-Specific Requirements

### Michigan (MI) ✅ COMPLETE
**Garnishment Rules:**
- Max: 25% of disposable income
- Renewal: Every 182 days (6 months)
- Filing Fee: $45

**Templates Active:**
1. Request and Writ of Garnishment (MC-12) - `wage_garnishment`
2. Disclosure Form (MC-14) - `wage_garnishment`
3. Periodic Notice to Debtor - `wage_garnishment`
4. Writ of Execution (Bank Levy) - `bank_levy`
5. Notice to Financial Institution - `bank_levy`
6. Abstract of Judgment - `property_lien`
7. Notice of Lien - `property_lien`

---

### Minnesota (MN) ⚠️ NEEDS TEMPLATES
**Garnishment Rules:**
- Max: 25% of disposable income (federal standard)
- Renewal: Every 70 days (shortest renewal period)
- Filing Fee: $55
- Interest Rate: 4% annual (simple interest)

**Required Templates:**
1. **Earnings Garnishment Summons** (`wage_garnishment`)
   - State Form: Court-specific
   - Merge Fields: employer_name, employer_address, debtor_name, garnishment_amount, judgment_amount, case_number, court_name
   
2. **Affidavit of Identification** (`wage_garnishment`)
   - Identifies judgment debtor for employer
   - Merge Fields: debtor_name, debtor_ssn_last4, debtor_address, case_number

3. **Notice to Debtor** (`wage_garnishment`)
   - Required by MN Statute 571.71
   - Merge Fields: debtor_name, debtor_address, garnishment_start_date, garnishment_amount, exemption_rights

4. **Writ of Execution** (`bank_levy`)
   - Standard execution for bank levies
   - Merge Fields: bank_name, bank_address, levy_amount, judgment_amount, case_number

5. **Notice of Levy** (`bank_levy`)
   - MN-specific levy notice
   - Hold Period: 14 days
   - Merge Fields: bank_name, debtor_name, levy_amount, response_due_date

6. **Transcript of Judgment** (`property_lien`)
   - Filed with county to create lien
   - Merge Fields: debtor_name, judgment_date, judgment_amount, interest_rate, court_name, case_number

7. **Notice of Filing** (`property_lien`)
   - Notice to debtor of lien filing
   - Merge Fields: debtor_name, property_address, lien_amount, filing_date, county

**Minnesota-Specific Notes:**
- Very short garnishment renewal period (70 days) - requires more frequent filings
- Simple interest calculation (not compounded)
- Lower filing fees than other states

---

### Wisconsin (WI) ⚠️ NEEDS TEMPLATES
**Garnishment Rules:**
- Max: **20% of disposable income** (MOST RESTRICTIVE)
- Renewal: Every 13 weeks (91 days)
- Filing Fee: $50
- Interest Rate: **12% annual** (HIGHEST)
- Bank Exemption: **$5,000** per account

**Required Templates:**
1. **Earnings Garnishment** (`wage_garnishment`)
   - WI Form EG-1
   - Merge Fields: employer_name, employer_address, debtor_name, garnishment_percentage (20%), case_number, court_name

2. **Earnings Statement** (`wage_garnishment`)
   - Employer must complete and return
   - Merge Fields: employer_name, debtor_name, pay_frequency, gross_earnings, deductions

3. **Notice to Defendant** (`wage_garnishment`)
   - WI Statute 812.35 requirement
   - Merge Fields: debtor_name, debtor_address, garnishment_start_date, exemption_rights

4. **Execution** (`bank_levy`)
   - Standard execution form
   - Must account for $5,000 exemption
   - Merge Fields: bank_name, levy_amount, exemption_amount, judgment_amount

5. **Notice of Garnishment** (`bank_levy`)
   - 20-day hold period
   - Merge Fields: bank_name, debtor_name, levy_amount, exemption_notice

6. **Judgment Lien Certificate** (`property_lien`)
   - Filed with Register of Deeds
   - Merge Fields: debtor_name, judgment_date, judgment_amount, court_name, case_number

7. **Notice of Lien** (`property_lien`)
   - Notice to debtor
   - Merge Fields: debtor_name, property_address, lien_amount, recording_date

**Wisconsin-Specific Notes:**
- **Most restrictive garnishment rules** (20% vs 25% in other states)
- **Highest interest rate** (12% annual)
- **Significant bank account exemption** ($5,000) - must subtract from levy amount
- **Very short garnishment period** (13 weeks) - frequent renewals needed
- **Longest judgment lifespan** (20 years)

---

### Illinois (IL) ⚠️ NEEDS TEMPLATES
**Garnishment Rules:**
- Max: **15% of disposable income** (MOST RESTRICTIVE OF ALL 5 STATES)
- Renewal: Every 180 days (6 months)
- Filing Fee: $60
- Interest Rate: 9% annual
- Bank Exemption: $4,000 per account

**Required Templates:**
1. **Wage Deduction Summons** (`wage_garnishment`)
   - IL-specific form
   - Only 15% garnishment allowed
   - Merge Fields: employer_name, employer_address, debtor_name, garnishment_amount (calculated at 15%), case_number

2. **Affidavit for Wage Deduction** (`wage_garnishment`)
   - Attorney/creditor must sign under oath
   - Merge Fields: creditor_name, judgment_amount, balance_owed, case_number

3. **Notice to Judgment Debtor** (`wage_garnishment`)
   - Required by 735 ILCS 5/12-808
   - Merge Fields: debtor_name, debtor_address, garnishment_start_date, exemption_rights

4. **Citation to Discover Assets** (`bank_levy`)
   - IL's unique citation process
   - Merge Fields: debtor_name, bank_name, judgment_amount, case_number

5. **Notice of Judgment** (`bank_levy`)
   - 30-day hold period
   - $4,000 exemption applies
   - Merge Fields: bank_name, debtor_name, levy_amount, exemption_amount

6. **Memorandum of Judgment** (`property_lien`)
   - Filed with county clerk
   - 7-year lifespan (shortest)
   - Merge Fields: debtor_name, judgment_date, judgment_amount, interest_rate, court_name

7. **Notice of Judgment Lien** (`property_lien`)
   - Notice to debtor
   - Merge Fields: debtor_name, property_address, lien_amount, recording_date, expiration_date

**Illinois-Specific Notes:**
- **Most restrictive garnishment rules** (15% - lowest of all 5 states)
- **Shortest judgment lifespan** (7 years)
- **Bank exemption** ($4,000) must be accounted for
- **Highest filing fees** ($60)
- **Citation process** for bank levies is unique to Illinois

---

### Indiana (IN) ⚠️ NEEDS TEMPLATES
**Garnishment Rules:**
- Max: 25% of disposable income
- Renewal: Every 180 days
- Filing Fee: $42 (lowest)
- Interest Rate: 8% annual
- Bank Hold: **60 days** (LONGEST of all states)

**Required Templates:**
1. **Proceedings Supplemental** (`wage_garnishment`)
   - IN-specific post-judgment discovery
   - Merge Fields: debtor_name, employer_name, case_number, judgment_amount

2. **Garnishment Order** (`wage_garnishment`)
   - Issued after proceedings supplemental
   - Merge Fields: employer_name, employer_address, debtor_name, garnishment_amount, pay_frequency

3. **Notice to Judgment Debtor** (`wage_garnishment`)
   - Required notice of garnishment
   - Merge Fields: debtor_name, debtor_address, garnishment_start_date, exemption_rights

4. **Writ of Execution** (`bank_levy`)
   - Standard execution form
   - 60-day hold period (longest)
   - Merge Fields: bank_name, bank_address, levy_amount, judgment_amount

5. **Notice of Garnishment** (`bank_levy`)
   - Bank must respond within 60 days
   - Merge Fields: bank_name, debtor_name, levy_amount, response_due_date

6. **Abstract of Judgment** (`property_lien`)
   - Filed with county recorder
   - 20-year lifespan (renewable)
   - Merge Fields: debtor_name, judgment_date, judgment_amount, court_name, case_number

7. **Notice of Lien** (`property_lien`)
   - Notice to debtor
   - Merge Fields: debtor_name, property_address, lien_amount, recording_date

**Indiana-Specific Notes:**
- **Longest bank hold period** (60 days vs 14-30 in other states)
- **Lowest filing fees** ($42)
- **20-year judgment lifespan** (renewable)
- **Proceedings Supplemental** process is unique to Indiana

---

## How to Add Templates for a State

### Step 1: Prepare Template Files
1. Obtain official court forms from state court website
2. Convert to `.docx` format (Microsoft Word)
3. Add merge fields using `{{field_name}}` syntax:
   - `{{case_number}}` - Case reference number
   - `{{court_name}}` - Name of court
   - `{{debtor_name}}` - Judgment debtor's full name
   - `{{debtor_address}}` - Full address
   - `{{debtor_ssn_last4}}` - Last 4 digits of SSN
   - `{{employer_name}}` - Employer name (wage garnishment)
   - `{{employer_address}}` - Employer address
   - `{{bank_name}}` - Bank name (bank levy)
   - `{{bank_address}}` - Bank address
   - `{{account_last4}}` - Last 4 of account number
   - `{{levy_amount}}` - Amount to levy
   - `{{garnishment_amount}}` - Periodic garnishment amount
   - `{{garnishment_percentage}}` - State-specific percentage
   - `{{judgment_amount}}` - Original judgment amount
   - `{{interest_accrued}}` - Interest accrued to date
   - `{{total_owed}}` - Total current balance
   - `{{property_address}}` - Property address (liens)
   - `{{lien_amount}}` - Amount of lien
   - `{{recording_date}}` - Date lien recorded
   - `{{response_due_date}}` - Deadline for response
   - `{{creditor_name}}` - Creditor/plaintiff name
   - `{{creditor_address}}` - Creditor address

### Step 2: Upload to Lovable Cloud Storage
1. Navigate to Backend → Storage → `document-templates` bucket
2. Create folder structure: `templates/{STATE_CODE}/`
   - Example: `templates/MN/`, `templates/WI/`, etc.
3. Upload each `.docx` file to the state folder

### Step 3: Create Database Records
Use the Template Uploader tool at `/admin/template-uploader` to:
1. Select the uploaded template file
2. Set **Category**: `court_form`
3. Set **Document Type**: 
   - `wage_garnishment`
   - `bank_levy`
   - `property_lien`
4. Set **State**: `MN`, `WI`, `IL`, or `IN`
5. Check "Requires Notary" if applicable (usually NO for court forms)
6. Add merge field mappings (auto-detected from template)
7. Save

### Step 4: Test Document Generation
1. Navigate to a test case in the target state
2. Go to "Generate Documents"
3. Select the new template
4. Verify merge fields populate correctly
5. Download and review generated document

### Step 5: Activate for Production
Once tested:
1. Mark template as `is_active = true`
2. Add to workflow steps for automatic generation
3. Train staff on state-specific requirements

---

## Merge Field Auto-Population

The `generate-document` edge function automatically populates these fields from case data:

### From `cases` table:
- `case_number`
- `court_name`
- `court_case_number`
- `debtor_name`
- `debtor_address` (constructed from address_line1, city, state, zip)
- `debtor_ssn_last4`
- `judgment_date`
- `judgment_amount` (original_judgment_amount)
- `judgment_state`

### From `organizations` table:
- `creditor_name` (organization name)
- `creditor_address`
- `creditor_phone`
- `creditor_email`

### From `debtor_assets` table (if asset_id provided):
- `employer_name`
- `employer_address`
- `estimated_income`
- `bank_name`
- `account_last4`
- `property_address`

### From `v_case_financials` view:
- `balance_principal`
- `balance_interest`
- `balance_costs`
- `balance_total` (used as `total_owed`)
- `total_collected`

### Calculated fields (from `stateConfig.ts`):
- `garnishment_percentage` - State-specific max %
- `garnishment_amount` - Calculated based on estimated income
- `response_due_date` - Auto-calculated based on state rules
- `exemption_amount` - State-specific bank exemption

---

## State Comparison Table

| Feature | MI | MN | WI | IL | IN |
|---------|----|----|----|----|-----|
| **Garnishment %** | 25% | 25% | 20% ⚠️ | 15% ⚠️ | 25% |
| **Renewal Days** | 182 | 70 ⚠️ | 91 | 180 | 180 |
| **Bank Hold Days** | 28 | 14 | 20 | 30 | 60 ⚠️ |
| **Bank Exemption** | $0 | $0 | $5,000 ⚠️ | $4,000 ⚠️ | $0 |
| **Interest Rate** | 6% | 4% | 12% ⚠️ | 9% | 8% |
| **Filing Fee** | $45 | $55 | $50 | $60 ⚠️ | $42 ✅ |
| **Judgment Life** | 10y | 10y | 20y | 7y ⚠️ | 20y |
| **Lien Renewal** | 10y | 10y | 10y | 7y | 10y |

⚠️ = Most restrictive/complex
✅ = Most favorable

---

## Priority Order for Implementation

### HIGH PRIORITY (Next 2-4 weeks):
1. **Illinois (IL)** - Most restrictive garnishment rules (15%), need templates ASAP
2. **Wisconsin (WI)** - High interest rate (12%), bank exemptions, frequent renewals

### MEDIUM PRIORITY (Next 4-8 weeks):
3. **Minnesota (MN)** - Short renewal period (70 days) creates operational burden
4. **Indiana (IN)** - Long bank hold period (60 days), proceedings supplemental process

---

## Technical Notes

### Database Schema
- `document_templates.state` column stores two-letter state code
- `document_templates.michigan_specific` is DEPRECATED (use `state = 'MI'` instead)
- Templates with `state = NULL` are generic (work across all states)

### Edge Function Logic
- `generate-document` validates template state matches `cases.judgment_state`
- Rejects mismatched states with clear error message
- Automatically applies state-specific calculations via `stateConfig.ts`

### State Configuration File
- Location: `src/lib/stateConfig.ts`
- Contains all state-specific rules and calculations
- Functions:
  - `getStateConfig(state)` - Get state configuration
  - `calculateWageGarnishment(state, income)` - Calculate garnishment amount
  - `calculateInterest(state, principal, days)` - Calculate interest
  - `isJudgmentEnforceable(state, judgmentDate)` - Check if judgment is still valid
  - `getRequiredForms(state, actionType)` - Get list of required forms

---

## Questions or Issues?

Contact development team for:
- Template formatting assistance
- Merge field troubleshooting  
- State-specific legal requirements
- Custom calculation logic

---

## Version History
- **v1.0** (2025-01-15): Initial multi-state setup guide created
- Michigan templates active, 4 states pending
