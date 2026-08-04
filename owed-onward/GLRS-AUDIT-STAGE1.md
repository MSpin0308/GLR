# Stage 1 Audit Report — Owed Onward / GLRS Website
# Date: 2026-02-09

## BUILD STATUS: CLEAN
- Zero TypeScript errors
- Zero broken imports
- 438 source files, 4639 modules
- 17 npm vulnerabilities (7 remaining after fix — deep deps in canvas/fabric)

## CODEBASE INVENTORY

### Pages: 142 total
- Public: 36 (landing, state SEO, industries, blog, tools)
- Admin: 74 (intake, enforcement, debtor intel, costs, templates, partners)
- Creditor: 22 (dashboard, cases, contracts, payouts, batches)
- Debtor: 3 (dashboard, payments, verification)
- Legal: 7 (terms, privacy, compliance, SOPs)

### Supabase Edge Functions: 65
- OSINT: 12 (property, employment, social, bank, vehicle, photo, etc.)
- Finance: 6 (calculate-commission, calculate-interest, process-payment, finalize-payout, release-held-payments, generate-1099)
- Documents: 4 (generate-document, generate-levy-packet, generate-statements, generate-blog-content)
- Notifications: 8 (send-case-notification, send-client-reminder, send-partner-invitation, etc.)
- Intelligence: 4 (intelligence-analyzer, recommend-enforcement, score-candidate, generate-debtor-predictions)
- Auth/Security: 7 (check-login, check-password, validate-admin-ip, mfa-setup, mfa-verify, etc.)
- Other: 24 (chatbot, calculators, tracers, sweeps, etc.)

### Database Tables: 70+ with 15 analytics views

## AGENT-TO-PAGE MAPPING

### Wednesday (Managing Partner)
- Operations Hub → Wednesday coordinates all workflows
- Admin Dashboard → Wednesday's overview
- Replace "Alex" chatbot with Wednesday widget (admin + creditor pages)

### PMO (Pipeline Manager)
- Operations Hub (badge tracking)
- Onboarding Pipeline (case workflow stages)
- Intake Queue / Intake Hub
- Case Activation
- Batch Queue

### Monday (Revenue)
- Leads Inbox
- Leads Analytics
- New Clients Queue
- Partner Intake Hub

### Tuesday (Marketing)
- Marketing Dashboard
- Marketing Analytics
- Blog Manager / Blog Editor
- SEO Metrics
- Letter Campaign Manager

### Success (Customer Success)
- Client Directory
- Client Management
- Creditor Dashboard (client-facing)
- New Partners Queue
- Partner Onboarding Pipeline

### Research (Investigation)
- All 12 OSINT edge functions map here
- Asset Discovery page
- Discovery Dashboard
- Debtor Intelligence page

### EnforcementPlanner (Strategy)
- Enforcement Dashboard (strategy recommendations)
- recommend-enforcement edge function
- Case Decision Points

### CourtOps (Court Forms)
- Enforcement Forms Manager
- Enforcement Procedures
- Enforcement Rules Manager
- Sheriff Directory

### DocForge (Drafting)
- Template Manager
- Template Editor
- Document generation functions
- generate-levy-packet function

### CollectionsOps (Ledger Intelligence)
- Costs Ledger
- Payment Distribution
- Payouts Admin
- Manual Payment
- Cost Catalog
- calculate-interest function (read-only interpretation)

### Friday (CFO)
- Cost Analysis
- Client Profitability
- Interest Rules
- Pricing Management
- calculate-commission function (oversight)
- finalize-payout function (approval)

### Sentinel (Security)
- Security Center
- Audit Log
- API Settings
- validate-admin-ip function

### Legal (Contracts)
- Contract Review
- Partner Contract Review
- Acknowledgment Review

### BI (Analytics)
- Enforcement Analytics
- Partner Analytics
- All v_* analytics views

### Vault (Data Gatekeeper)
- Document access control layer across all pages
- Debtor Intelligence data gating

### Academy (Knowledge)
- Internal SOPs page
- Enforcement Rules (SOP maintenance)
- Enforcement Procedures (documentation)

### Router (Budget)
- API Settings (cost monitoring)
- Model routing for all AI edge functions

## SUPABASE FUNCTIONS → AGENT OVERLAP

Functions that agents can REPLACE or ENHANCE:
- chatbot → Wednesday (direct replacement)
- recommend-enforcement → EnforcementPlanner
- intelligence-analyzer → Research + EnforcementPlanner
- generate-document → DocForge
- generate-levy-packet → DocForge + CourtOps
- lookup-court-sheriff → CourtOps
- All 12 osint-* functions → Research agent
- generate-debtor-predictions → Research + BI
- score-candidate → Research

Functions that MUST stay in Supabase (server-side logic):
- calculate-commission (DB triggers)
- calculate-interest (DB triggers)
- process-payment (financial mutation)
- finalize-payout (financial mutation)
- release-held-payments (financial mutation)
- All send-* notification functions (email delivery)
- All auth/security functions (server-side only)

## ISSUES FOUND

### Critical: None (build is clean)

### High Priority:
1. Chatbot "Alex" should be replaced with Wednesday on admin pages
2. Large bundle size (5.4MB) needs code splitting
3. 7 remaining npm vulnerabilities in canvas/fabric deps

### Medium Priority:
4. OSINT functions are mock/placeholder — need real API integration
5. No rate limiting on public form submissions
6. Document generation uses client-side PDF — should move server-side

### Low Priority:
7. Some admin pages may have redundant functionality
8. Blog content generation uses separate AI — should route through Router
9. lovable-tagger plugin only needed in dev mode (already handled)
