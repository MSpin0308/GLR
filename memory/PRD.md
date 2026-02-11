# GLRS System — Current State & Roadmap
# Updated: 2026-02-10

## What's Built & Working

### Agent System (27 agents)
- All configured for GLRS judgment recovery
- Doctrine v1 governing all agents
- Router budget control ($8/day, $55/week, $250/month)
- Vault data gating (Tier 0/Tier 1)
- Session TTL + workspace watchdog
- All on OpenRouter (no Emergent LLM key)

### Automation Pipelines
- Research auto-search (OSINT)
- Enforcement analysis (EnforcementPlanner)
- Court forms lookup (CourtOps, 5-state court URLs, WI WCCA API working)
- Document auto-draft (DocForge)
- Cost auto-logging per case action
- Pre-assignment verification (court record tool)
- PDF form cache (upload once, auto-fill forever)

### Enforcement Engine
- 32+ methods in registry with per-state statutes
- Enforcement readiness scoring (60+ fields → method availability)
- "Missing data → which discovery tool to use" logic
- Guided workflow engine (step-by-step with timelines, guardrails, renewals)
- WI wage garnishment (8 steps), MI wage garnishment (5 steps), WI bank levy (5 steps), WI debtor exam (5 steps)

### GLRS Website (Live)
- Full Lovable site as default preview
- 142 pages (public, admin, creditor, debtor)
- Wednesday chat widget in admin + creditor pages
- Agent toolbar on case detail pages
- Creditor getting started checklist
- Remote notarization option (Proof.com)
- Court case number on submission forms
- Debtor payment history page

### Data Models
- Master debtor data model (60+ fields mapped to enforcement methods)
- OSINT intelligence model (79 pre-skiptrace fields)
- Sierra vault structure v1.1 (clients/cases/batches)
- Commission governance (snapshot at activation)

## What's Next (Priority Order)

### P0 — Critical Path
1. Update creditor submission forms to capture all known debtor intel
2. Wire enforcement readiness into the decision tree (replace separate panel)
3. Add OSINT fields to intelligence tab
4. Complete workflow templates for all 5 states × key methods
5. Test full end-to-end flow: submit → qualify → assign → investigate → enforce → collect

### P1 — Core Features
6. Academy statute library (per state enforcement laws)
7. County knowledge base auto-population (clerk, sheriff, court contacts)
8. Notification/alert system for deadlines
9. Partner commission tracking
10. Form upload UI in workflow steps

### P2 — Enhancement
11. Remaining 79 methods as workflow templates
12. IL county-specific form URLs
13. Rolodex auto-fill from cached county data
14. Client portal improvements (case tracking, payment plans)
15. Debtor portal improvements (dispute flow, payment arrangements)
