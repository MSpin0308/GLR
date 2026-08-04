# GLRS Agent Integration Progress

## Stage 1: Audit ✅
- Build clean, 438 files, 142 pages, 65 Supabase functions
- Agent-to-page mapping: GLRS-AUDIT-STAGE1.md
- 7 npm vulnerabilities (deep deps, non-blocking)

## Stage 2: Bridge API + Chat Widget ✅
- Agent Bridge API: /api/bridge/chat, /api/bridge/agents, /api/bridge/status
- WednesdayChat component with agent selector (7 quick-switch agents)
- Context-aware: auto-detects page type and routes to appropriate agent

## Stage 3: Layout Integration ✅
- DashboardLayout injects WednesdayChat for admin + creditor pages
- Page-to-agent context mapping (intake→PMO, enforcement→EnforcementPlanner, etc.)
- Admin users see "Wednesday", creditor users see "Support" (Success agent)
- Agent picker dropdown: switch between Wednesday, Support, Research, Enforcement, CourtOps, Collections, Friday
- Site builds clean and serves from /api/cockpit/glrs/

## Stage 4: TODO
- Wire Supabase case data to agent context
- Replace OSINT edge functions with Research agent
- Replace recommend-enforcement with EnforcementPlanner
- Replace document generation with DocForge
- Wire CollectionsOps to financial pages
- Production deployment
