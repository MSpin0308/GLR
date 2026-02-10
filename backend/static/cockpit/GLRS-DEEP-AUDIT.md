# GLRS DEEP AUDIT — Admin Pages vs Agent System vs Sierra Training
# Date: 2026-02-10
# Sources: JRTM Edition 7.2, SJR State-By-State Guide, 74 Admin Pages, 27 Agents

============================================================
## STATE REFERENCE (From SJR Guide)
============================================================

| State | Renewal | Interest | Small Claims | Higher Court |
|-------|---------|----------|-------------|--------------|
| MI | 10 years | Per MCL 600.6013 | $3,000 | $25,000 (District) |
| IN | 20 years | 8% | $6,000 | $10,000 (County) |
| IL | 7 years (revivable to 20) | 9% | $5,000 | $15,000 (Municipal) |
| WI | 20 years | 12% | $5,000 | Circuit (exclusive) |
| MN | 10 years | Treasury-based | $7,500 | $15,000 (County) |

============================================================
## SIERRA TRAINING WORKFLOW → AGENT MAPPING
============================================================

### Phase 1: INTAKE & QUALIFICATION
Sierra: Lead solicitation → First contact → Pre-screening → Negotiate assignment
Site Pages: LeadsInbox, IntakeHub, IntakeQueue, NewClientsQueue, CaseQualifier
Agents: Monday (leads), PMO (pipeline), Wednesday (decisions)

VERDICT:
- KEEP: IntakeHub (PMO's command center)
- KEEP: LeadsInbox (Monday's pipeline)
- KEEP: NewClientsQueue (onboarding funnel)
- MERGE: IntakeQueue → into IntakeHub (redundant separate view)
- KEEP: CaseQualifier (public tool, feeds leads)

### Phase 2: ASSIGNMENT & CONTRACTS
Sierra: Contracts → Acknowledgment of Assignment → Notarization → Filing with court
Site Pages: ContractReview, AcknowledgmentReview, NotarizationQueue, NotarizationSettings, CaseActivation
Agents: Legal (contract review), Wednesday (approval), DocForge (template generation)

VERDICT:
- KEEP: ContractReview (Legal agent reviews, human approves)
- KEEP: AcknowledgmentReview (critical — court filing prep)
- KEEP: NotarizationQueue (human process, can't automate)
- KEEP: NotarizationSettings (config)
- KEEP: CaseActivation (commission snapshot happens here)

### Phase 3: INVESTIGATION (Skip Tracing & Asset Location)
Sierra: Build working profile → Public records → Private records → Social media → Verify
Site Pages: DebtorIntelligence, AssetDiscovery, DiscoveryDashboard, AssetDiscoveryIntegration
Agents: Research (OSINT), Vault (data gating), EnforcementPlanner (strategy)
Supabase Functions: 12 osint-* functions, intelligence-analyzer, score-candidate

VERDICT:
- KEEP: DebtorIntelligence (Research agent's workspace — show OSINT results)
- KEEP: AssetDiscovery (Research agent feeds this)
- MERGE: DiscoveryDashboard → into DebtorIntelligence (same data, different view)
- REMOVE: AssetDiscoveryIntegration (config page — move to API Settings)
- ENHANCE: Research agent replaces manual OSINT triggers

### Phase 4: ENFORCEMENT PLANNING
Sierra: Choose enforcement method → Prepare documents → Issue writ → Instruct levying officer
Site Pages: EnforcementDashboard, EnforcementWorkflow, EnforcementRulesManager, EnforcementFormsManager, EnforcementProcedures, EnforcementAnalytics
Agents: EnforcementPlanner (strategy), CourtOps (forms), DocForge (drafts)

VERDICT:
- KEEP: EnforcementDashboard (EnforcementPlanner's strategy view)
- KEEP: EnforcementWorkflow (step-by-step per case)
- MERGE: EnforcementRulesManager + EnforcementProcedures → single "Enforcement Rules" page (Academy maintains)
- KEEP: EnforcementFormsManager (CourtOps manages form library)
- KEEP: EnforcementAnalytics (BI agent feeds)

### Phase 5: ENFORCEMENT EXECUTION
Sierra: Writs, levies, garnishments, liens, debtor exams, motions
Site Pages: SheriffDirectory, ServiceStatusDashboard, RenewalTracker, LetterCampaignManager
Agents: CourtOps (forms/procedures), PMO (deadline tracking), DocForge (draft documents)

VERDICT:
- KEEP: SheriffDirectory (CourtOps reference — process server contacts)
- KEEP: ServiceStatusDashboard (PMO tracks service attempts)
- KEEP: RenewalTracker (critical — judgment expiration tracking per state)
- KEEP: LetterCampaignManager (automated correspondence, Wednesday triggers)

### Phase 6: COLLECTIONS & PAYMENTS
Sierra: Receive funds → Calculate costs/interest → Disburse → Issue satisfaction
Site Pages: ManualPayment, PaymentDistribution, PayoutsAdmin, CostsLedger, CostCatalog, CostAnalysis, InterestRules, ClientProfitability
Agents: CollectionsOps (ledger intelligence), Friday (financial authority), Router (budget)

VERDICT:
- KEEP: ManualPayment (human records payments)
- KEEP: PaymentDistribution (Friday approves splits)
- KEEP: PayoutsAdmin (Friday's payout workspace)
- KEEP: CostsLedger (CollectionsOps reads, human writes)
- KEEP: CostCatalog (standard cost definitions)
- KEEP: InterestRules (per-state interest config — critical)
- MERGE: CostAnalysis + ClientProfitability → single "Financial Analytics" page (BI + Friday)

### Phase 7: CLIENT MANAGEMENT
Sierra: Communication → Updates → Referrals → Satisfaction
Site Pages: ClientDirectory, ClientManagement, ClientCases, OnboardingPipeline, ArchivedClients, RejectedCases
Agents: Success (client comms), PMO (pipeline), Wednesday (decisions)

VERDICT:
- KEEP: ClientDirectory (master client list)
- MERGE: ClientManagement → into ClientDirectory (redundant detail view)
- KEEP: ClientCases (per-client case list)
- KEEP: OnboardingPipeline (PMO's workflow tracker)
- KEEP: ArchivedClients (compliance — need audit trail)
- KEEP: RejectedCases (compliance — rejection records)

### Phase 8: PARTNER PROGRAM
Sierra: Not covered (GLRS-specific)
Site Pages: PartnerIntakeHub, NewPartnersQueue, PartnerManagement, PartnerAnalytics, PartnerContractReview, PartnerCaseReview, PartnerOnboardingPipeline
Agents: Monday (revenue), Success (partner support), Legal (contracts)

VERDICT:
- KEEP: PartnerIntakeHub (Monday's partner funnel)
- KEEP: NewPartnersQueue (onboarding)
- MERGE: PartnerManagement + PartnerAnalytics → single "Partners" page
- KEEP: PartnerContractReview (Legal reviews)
- KEEP: PartnerCaseReview (partner-submitted cases)
- KEEP: PartnerOnboardingPipeline (PMO tracks)

### Phase 9: MARKETING & CONTENT
Sierra: Solicitation letters, business cards, website
Site Pages: MarketingDashboard, MarketingAnalytics, LeadsAnalytics, BlogManager, BlogEditor, SEOMetrics, EmailTemplates
Agents: Tuesday (content), BI (analytics), Monday (leads)

VERDICT:
- MERGE: MarketingDashboard + MarketingAnalytics + LeadsAnalytics → single "Marketing & Leads" page
- KEEP: BlogManager + BlogEditor (Tuesday's content workspace)
- KEEP: SEOMetrics (Tuesday monitors)
- KEEP: EmailTemplates (DocForge + Tuesday manage templates)

### Phase 10: SYSTEM & COMPLIANCE
Sierra: FDCPA, GLBA, HIPAA compliance, record keeping
Site Pages: SecurityCenter, AuditLog, APISettings, BusinessSettings, PricingManagement, DebtorUserManagement, DebtorConflicts, BankruptcyCases, TemplateManager, TemplateEditor, TemplateUploader, TemplateVerifier, TemplateFieldChecker, TemplateBackslashFixer, RolodexManager
Agents: Sentinel (security), Academy (SOPs), Keeper (system), Vault (data), Router (costs)

VERDICT:
- KEEP: SecurityCenter (Sentinel's workspace)
- KEEP: AuditLog (Sentinel monitors)
- KEEP: APISettings (Keeper + Router manage)
- KEEP: BusinessSettings (Wednesday configures)
- KEEP: PricingManagement (Friday + Wednesday)
- KEEP: DebtorUserManagement (debtor portal admin)
- KEEP: DebtorConflicts (critical — same debtor, multiple cases)
- KEEP: BankruptcyCases (critical — bankruptcy stay tracking)
- MERGE: All Template* pages → single "Template Manager" (DocForge manages)
  - TemplateManager (KEEP as main)
  - TemplateEditor (KEEP — embedded)
  - TemplateUploader (MERGE into TemplateManager)
  - TemplateVerifier (MERGE — Reliability agent checks)
  - TemplateFieldChecker (MERGE)
  - TemplateBackslashFixer (MERGE — one-time utility)
- KEEP: RolodexManager (vendor/contact directory)

============================================================
## SUMMARY: PAGE DISPOSITION
============================================================

### KEEP AS-IS (Agent-Enhanced): 42 pages
IntakeHub, LeadsInbox, NewClientsQueue, CaseQualifier,
ContractReview, AcknowledgmentReview, NotarizationQueue, NotarizationSettings, CaseActivation,
DebtorIntelligence, AssetDiscovery,
EnforcementDashboard, EnforcementWorkflow, EnforcementFormsManager, EnforcementAnalytics,
SheriffDirectory, ServiceStatusDashboard, RenewalTracker, LetterCampaignManager,
ManualPayment, PaymentDistribution, PayoutsAdmin, CostsLedger, CostCatalog, InterestRules,
ClientDirectory, ClientCases, OnboardingPipeline, ArchivedClients, RejectedCases,
PartnerIntakeHub, NewPartnersQueue, PartnerContractReview, PartnerCaseReview, PartnerOnboardingPipeline,
BlogManager, BlogEditor, SEOMetrics, EmailTemplates,
SecurityCenter, AuditLog, APISettings, BusinessSettings, PricingManagement,
DebtorUserManagement, DebtorConflicts, BankruptcyCases, TemplateManager, TemplateEditor, RolodexManager,
OperationsHub, AdminCaseDetail, BatchQueue

### MERGE (Combine into another page): 15 pages
- IntakeQueue → IntakeHub
- DiscoveryDashboard → DebtorIntelligence
- AssetDiscoveryIntegration → APISettings
- EnforcementRulesManager + EnforcementProcedures → "Enforcement Rules"
- CostAnalysis + ClientProfitability → "Financial Analytics"
- ClientManagement → ClientDirectory
- PartnerManagement + PartnerAnalytics → "Partners"
- MarketingDashboard + MarketingAnalytics + LeadsAnalytics → "Marketing & Leads"
- TemplateUploader + TemplateVerifier + TemplateFieldChecker + TemplateBackslashFixer → TemplateManager

### REMOVE: 0 pages
(All pages have a function — none are truly redundant)

### NEW PAGES NEEDED: 3
- Agent Hub (from Mission Control — manage 27 agents)
- Agent Cost Control (Router budget, model routing)
- Wednesday Command Center (admin chat + system overview)

============================================================
## WORKFLOW: COMPLETE CASE LIFECYCLE WITH AGENTS
============================================================

```
1. LEAD ARRIVES (website form / partner referral / bulk submission)
   → Monday flags in LeadsInbox
   → PMO assigns to IntakeHub queue

2. QUALIFICATION (IntakeHub)
   → Research runs OSINT (public records, court search)
   → EnforcementPlanner provides preliminary viability assessment
   → Wednesday reviews and decides: ACCEPT / REJECT / NEEDS INFO

3. CONTRACT & ASSIGNMENT (ContractReview → CaseActivation)
   → Legal reviews contract template
   → DocForge generates assignment documents
   → Client signs (ContractSigning page)
   → Notarization (NotarizationQueue — human process)
   → Case activated → commission_rate_snapshot locked
   → PMO moves case to INVESTIGATION stage

4. INVESTIGATION (DebtorIntelligence)
   → Research runs full OSINT suite:
     - Property search (county assessor)
     - Employment search
     - Vehicle search
     - Bank account indicators
     - Social media profiling
   → Vault gates all PII (Tier 0 restricted, Tier 1 for agents)
   → Results populate DebtorIntelligence page

5. ENFORCEMENT PLANNING (EnforcementDashboard)
   → EnforcementPlanner classifies all available methods:
     - AVAILABLE NOW (has all data)
     - CONDITIONAL (missing data → recommend OSINT or paid service)
     - NOT AVAILABLE (legal/factual barrier)
   → CourtOps pulls jurisdiction-specific forms (cache-first)
   → Wednesday + human choose enforcement path

6. ENFORCEMENT EXECUTION (EnforcementWorkflow)
   → DocForge drafts court documents (DRAFT only)
   → Human reviews and files with court
   → PMO tracks deadlines and service status
   → SheriffDirectory for process server contacts
   → RenewalTracker for judgment expiration dates

7. COLLECTIONS (CostsLedger → PayoutsAdmin)
   → CollectionsOps reads financial ledger (read-only)
   → Payments recorded (ManualPayment)
   → Interest calculated per InterestRules (per state)
   → Friday approves payout splits (PaymentDistribution)
   → Payouts processed (PayoutsAdmin)

8. CLOSURE
   → Satisfaction of judgment filed (human)
   → Case archived (ArchivedClients)
   → BI generates performance metrics
```

============================================================
## AGENT RESPONSIBILITIES (FINAL)
============================================================

| Agent | Primary Pages | Role |
|-------|--------------|------|
| Wednesday | OperationsHub, AdminCaseDetail | Orchestrator, decision-maker |
| PMO | IntakeHub, OnboardingPipeline, ServiceStatus | Pipeline, deadlines |
| Monday | LeadsInbox, PartnerIntakeHub | Revenue, leads, partners |
| Tuesday | BlogManager, SEOMetrics, EmailTemplates | Marketing, content |
| Success | ClientDirectory (creditor-facing) | Client support, retention |
| Research | DebtorIntelligence, AssetDiscovery | OSINT, public records |
| EnforcementPlanner | EnforcementDashboard | Strategy, method selection |
| CourtOps | EnforcementFormsManager | Court forms, procedures |
| DocForge | TemplateManager | Document drafting |
| CollectionsOps | CostsLedger | Ledger intelligence (read-only) |
| Friday | PayoutsAdmin, InterestRules, PricingMgmt | Finance, payouts |
| Sentinel | SecurityCenter, AuditLog | Security, compliance, veto |
| Legal | ContractReview, PartnerContractReview | Contract review, risk flags |
| BI | EnforcementAnalytics, Financial Analytics | Metrics, dashboards |
| Vault | (data layer) | PII gating, redaction |
| Academy | Enforcement Rules page | SOPs, playbooks |
| Router | APISettings + Cost Control | Model routing, budget |
| Keeper | (system layer) | Infrastructure health |
| Watchtower | (monitoring) | Law/procedure change alerts |
| Saturday | (strategy) | Expansion, long-term planning |
| Sunday | (R&D) | Process innovation |
| Control | (design) | Workflow/UX proposals |
| People | (HR) | Staffing, contractor roles |
| Reliability | (QA) | Release gates, quality checks |

============================================================
## STATE-SPECIFIC CONFIGURATION NEEDED
============================================================

Each state needs in the system:
1. Interest rate + calculation method
2. Judgment renewal period + deadline tracking
3. Court structure + jurisdictional limits
4. Wage garnishment limits + exemptions
5. Available enforcement methods
6. Required forms per enforcement type
7. Filing fees and service costs

These should be configured in:
- InterestRules page (per state)
- EnforcementRulesManager (per state procedures)
- CourtOps forms cache (per state/county)
- CostCatalog (per state filing fees)
