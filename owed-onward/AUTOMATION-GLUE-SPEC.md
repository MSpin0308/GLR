# GLRS Automation Glue — Master Specification
# This drives the agent automation wiring

## PRINCIPLE: Case-Driven, Compliance-First
- Nothing runs in bulk. Every action tied to a specific case.
- When a case triggers a search/action for the first time in a jurisdiction, results are cached for future cases.
- All cached procedures must cite the statute/rule source.
- Academy creates SOPs from successful case workflows automatically.

## PIPELINE 1: Research Auto-Search
### Trigger: Case enters INVESTIGATION stage OR new debtor info added
### Flow:
1. PMO moves case to INVESTIGATION
2. Research agent receives case metadata (Tier 1 — redacted by Vault)
3. Research runs OSINT in priority order:
   a. Court records search (judgment court + debtor county if different)
   b. Property/tax assessor search (debtor county)
   c. Secretary of State (business filings)
   d. Employment indicators (public sources first)
   e. Social media profiling
   f. Vehicle records (where publicly available)
4. Each search result → stored in /cases/CASE-{id}/03_investigation/
5. Each search → auto-logs a cost entry via CollectionsOps
6. Results populate DebtorIntelligence page
7. If sufficient data: EnforcementPlanner auto-generates strategy assessment
8. If insufficient: Research recommends paid service escalation (human approves)

### Cost Logging:
- OSINT (AI-powered): $1.00 per search suite (covers token costs)
- Individual searches: $0.25 each if run separately
- Paid skip trace: actual vendor cost + $5 processing fee
- All costs recorded as "recoverable from debtor" category

## PIPELINE 2: Jurisdiction Intelligence (Case-Driven + Caching)
### Trigger: Case jurisdiction identified (state + county)
### Flow:
1. CourtOps checks forms cache: /root/clawd/vault-data/forms-library/{STATE}/{COUNTY}/
2. If cache hit AND < 90 days old → use cached data
3. If cache miss → CourtOps searches:
   a. State court website for statewide forms
   b. County court website for county-specific forms
   c. State statutes for procedural requirements
4. For each enforcement type (garnishment, levy, lien, renewal, etc.):
   - Identify required forms (official court forms first)
   - Identify filing fees
   - Identify service requirements
   - Identify timing requirements (notice periods, waiting periods)
   - Identify debtor notification requirements
5. Results cached in forms library AND stored in case folder
6. Academy auto-creates SOP if this is a new jurisdiction

### State Court Websites (Primary Sources):
- MI: courts.michigan.gov
- IN: courts.in.gov
- IL: illinoiscourts.gov
- WI: wicourts.gov
- MN: mncourts.gov

## PIPELINE 3: Document Auto-Fill
### Trigger: Human selects enforcement action on EnforcementWorkflow page
### Flow:
1. EnforcementPlanner confirms method is AVAILABLE
2. CourtOps provides: required forms + requirements checklist
3. DocForge auto-fills from case.json:
   - Debtor name, address (from case data)
   - Creditor/assignee info (GLRS standard)
   - Court name, case number, county
   - Judgment amount, date, interest
   - Specific enforcement details (employer name for garnishment, bank for levy, etc.)
4. For court-provided forms: fill in fields, generate completed PDF
5. For non-court forms (levy instructions, sheriff instructions, cover letters):
   - DocForge drafts in proper pleading format per state
   - Includes all required statutory citations (from CourtOps)
   - Marked as DRAFT until human reviews
6. All documents saved to /cases/CASE-{id}/05_enforcement/drafts/
7. Human reviews, approves, then files via eCourt

### Auto-Fill Field Mapping:
| Form Field | Source |
|------------|--------|
| Plaintiff/Creditor | GLRS standard info |
| Defendant/Debtor | case.json debtor_name |
| Case Number | case.json court_case_number |
| Court Name | case.json court_name |
| County | case.json judgment_county |
| State | case.json judgment_state |
| Judgment Amount | case.json original_judgment_amount |
| Judgment Date | case.json judgment_date |
| Interest Rate | InterestRules per state |
| Current Balance | balance_ledger (CollectionsOps reads) |
| Employer Name | debtor_intelligence.employment |
| Bank Name | debtor_intelligence.banking |
| Property Address | debtor_intelligence.property |

## PIPELINE 4: Cost Auto-Logging
### Trigger: Any agent action that incurs cost
### Flow:
1. Router logs every routing decision with model + tokens
2. After each agent task completion:
   - Router calculates estimated cost
   - Creates cost entry in case_costs table:
     - case_id
     - cost_type: "ai_research" | "ai_drafting" | "filing_fee" | "service_fee" | "skip_trace"
     - amount (rounded up to nearest standard fee)
     - recoverable: true/false
     - vendor: "internal_ai" | vendor name
     - description
     - created_at
3. Standard fee schedule (internal AI costs → client-facing charges):
   - Public records search suite: $3.00 (actual AI cost: ~$0.02)
   - Individual OSINT search: $1.00
   - Document draft generation: $2.00
   - Enforcement strategy analysis: $2.00
   - Form auto-fill: $1.50
   - Skip trace (paid): actual cost + $5.00
   - Filing fee: actual court fee (pass-through)
   - Service fee: actual process server fee (pass-through)

## PIPELINE 5: Enforcement Step Tracking
### Trigger: Each step in enforcement workflow
### Flow:
1. EnforcementPlanner recommends action
2. Human approves on EnforcementWorkflow page
3. System tracks:
   - What was filed / served / sent
   - Date filed
   - Expected response date (per state rules)
   - Next action date
   - Notification requirements (debtor letters, etc.)
4. PMO monitors deadlines
5. When deadline approaches: alert to OperationsHub
6. When response received: update case, trigger next step

### Debtor Notification Requirements (Per State):
- Must send required notices before certain enforcement actions
- DocForge generates notice letters from templates
- Letters saved to /cases/CASE-{id}/07_correspondence/
- Human prints and mails (or triggers letter service)
- System tracks: letter sent date, method, tracking number

## CONTRACT & NOTARIZATION FLOW
### Trigger: Case approved for activation
### Three Options for Client:
1. DOWNLOAD & MAIL:
   - DocForge generates acknowledgment of assignment
   - Client downloads PDF from creditor portal
   - Client gets notarized at bank/notary (free)
   - Client mails original to GLRS
   - Admin marks received + verified on AcknowledgmentReview page

2. UPLOAD SIGNED:
   - Same generation + download
   - Client gets notarized
   - Client scans and uploads via creditor portal
   - Admin verifies signature + notary seal on AcknowledgmentReview page

3. REMOTE NOTARIZATION (Third-Party):
   - Integration with online notarization service (e.g., Notarize.com, NotaryCam)
   - Client completes signing + notarization online
   - Cost: ~$25 per notarization
   - GLRS policy: client pays upfront OR credited against first recovery
   - System tracks: notarization status, vendor, cost, completion date
   - Auto-marks as verified when vendor confirms

### Contract Types (Already in System):
- Tier 1: Single case assignment
- Tier 2: Batch/multiple case assignment
- Tier 3: Master agreement with Schedule A add-ons (partners)
- Amendment contracts for adding cases to existing agreements

## DEBTOR CONFLICT HANDLING
### When Research finds a debtor match across cases:
1. Flag in DebtorConflicts page
2. Show all cases involving this debtor
3. Priority rules: first case assigned = first to enforce
4. Second creditor's case goes to HOLD until first case resolves
5. All debtor intel shared across cases (same debtor, centralized profile)
6. When first case resolves: auto-alert PMO to activate next case
