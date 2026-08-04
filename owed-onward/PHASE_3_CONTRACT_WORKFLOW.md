# Phase 3: Contract Signing Workflow - COMPLETE

## Status Workflow

```
pending_review → contract_pending → contract_signed → active → settled/closed/dormant/legal_action
```

### Status Definitions

1. **pending_review**: Initial submission, awaiting staff approval
2. **contract_pending**: Approved by staff, BOTH documents generated, awaiting creditor signature
3. **contract_signed**: BOTH documents electronically signed by creditor, awaiting notarization verification
4. **active**: Case activated for collection activities after staff verification
5. **settled**: Debt fully paid
6. **closed**: Case closed for other reasons
7. **dormant**: No activity, temporarily paused
8. **legal_action**: Escalated to court/legal proceedings
9. **rejected**: Case rejected during intake

## Workflow Steps

### Step 1: Case Approval (Admin/Staff)
**File**: `src/pages/admin/IntakeQueue.tsx`

- Staff reviews pending case
- Approves with assignment type (contingency/outright/reassignment)
- Sets commission rate snapshot
- **Status changes**: `pending_review` → `contract_pending`
- **Action**: Auto-generates **TWO documents**:
  1. Main contract (based on assignment_type):
     - `contingency` → "Purchase of Judgement Agreement"
     - `outright` → "Purchase Judgment Outright"
     - `reassignment` → "Re-Assignment of Judgment"
  2. Acknowledgment of Assignment (always required for court filing)

### Step 2: Contract Generation (Automatic)
**Edge Function**: `supabase/functions/generate-document/index.ts`

- Two templates selected based on case:
  1. Main contract template (based on `assignment_type`)
  2. Acknowledgment of Assignment template
- Merge fields populated from case data for both documents
- Both documents stored in `documents` table with appropriate `document_type`

### Step 3: Contract Notification (Admin/Staff)
**File**: `src/pages/admin/ContractReview.tsx`

- Staff reviews generated documents
- Sends notification to creditor via email with link to signing page
- Creditor receives link: `/creditor/contract?case_id={case_id}`

### Step 4: Contract Signing (Creditor)
**File**: `src/pages/creditor/ContractSigning.tsx`

- Creditor reviews BOTH documents in single session:
  - Main Assignment Contract
  - Acknowledgment of Assignment (for court filing)
- Electronic signature consent checkbox (covers both documents)
- Signs all documents simultaneously
- **Status changes**: `contract_pending` → `contract_signed`
- **Actions**:
  - Updates ALL documents' `signed_at` timestamp
  - Updates ALL documents' `signed_by` with user_id
  - Records signature metadata (user_agent, timestamp) for all documents
  - Updates case status to `contract_signed`

### Step 5: Manual Case Activation (Admin/Staff)
**File**: `src/pages/admin/CaseActivation.tsx`

- Staff reviews cases in `contract_signed` status
- Verifies both documents are properly signed
- Checks notarization status (if required by templates)
- **Two Actions Available**:
  1. **Activate**: Changes status to `active` for collection
  2. **Return for Re-Notarization**: Resets notary_status to `required` for both documents
- **Status changes**: `contract_signed` → `active` (manual activation only)

## Template Configuration

### Contract Templates

| Template Name | Category | Document Type | Assignment Type | Notary Required |
|--------------|----------|---------------|-----------------|-----------------|
| Purchase Judgment Outright | contract | assignment_of_judgment | outright | Yes |
| Purchase of Judgement Agreement | contract | assignment_of_judgment | contingency | Yes |
| Re-Assignment of Judgment | form | assignment_of_judgment | reassignment | Yes |
| Acknowledgment of Assignment | form | acknowledgment_of_assignment | (any) | Yes |

### Template Selection Logic

```typescript
// In IntakeQueue.tsx - Generate BOTH documents
const contractTemplateName = assignmentType === 'outright' 
  ? 'Purchase Judgment Outright'
  : 'Purchase of Judgement Agreement';

// Main contract
const { data: mainTemplate } = await supabase
  .from('document_templates')
  .select('id')
  .eq('document_type', 'assignment_of_judgment')
  .eq('name', contractTemplateName)
  .eq('is_active', true)
  .single();

// Acknowledgment (always required)
const { data: ackTemplate } = await supabase
  .from('document_templates')
  .select('id')
  .eq('document_type', 'acknowledgment_of_assignment')
  .eq('is_active', true)
  .single();
```

## Database Schema

### Enum Values
```sql
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'contract_pending';
ALTER TYPE case_status ADD VALUE IF NOT EXISTS 'contract_signed';
```

### Documents Table
```sql
-- Key fields for contract tracking
signed_at: timestamp with time zone
signed_by: uuid (references user)
signature_data: jsonb {
  ip_address: string,
  user_agent: string,
  timestamp: string
}
notary_status: notary_status enum ('n/a', 'required', 'completed')
```

## Security Considerations

1. **RLS Policies**: Creditors can only view/sign contracts for their own cases
2. **Signature Verification**: Metadata captured (user agent, timestamp) for all documents
3. **Status Transitions**: One-way flow, cannot revert statuses
4. **Audit Trail**: All status changes logged in audit_log table
5. **Two-Document Verification**: Staff must verify both documents before activation

## Key Features

1. **Single Signing Session**: Creditor signs both documents at once, reducing friction
2. **Court Filing Ready**: Acknowledgment of Assignment generated automatically for court filing
3. **Manual Verification**: Staff verifies notarization before case activation
4. **Re-Notarization Process**: Staff can return documents for re-notarization if needed
5. **Comprehensive Tracking**: Both documents tracked individually with shared case status

## Next Steps (Phase 5 & Beyond)

1. ✅ Notarization Queue - COMPLETE (Phase 4)
2. ✅ Manual case activation with verification - COMPLETE
3. ⏳ Automated notifications for each status change
4. ⏳ Integration with Proof.com for automated notarization
5. ⏳ Contract template versioning
6. ⏳ Contract amendment workflow
