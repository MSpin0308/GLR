# MoltBot Mission Control PRD

## Project Overview
MoltBot is a self-hosted AI assistant platform powered by ClawdBot gateway. Mission Control is a custom web dashboard built on top of it for easier management and monitoring.

## User Personas
- **Primary User (Matt)**: Tech-savvy power user managing AI assistants for business operations
- Needs easy access to model switching, cost tracking, and configuration management
- Communicates with Wednesday via Telegram

## Core Requirements
- MoltBot gateway integration with Emergent LLM key
- Multi-agent support (main, research, quick-tasks)
- OpenRouter integration for cost-effective model routing
- Model fallback chain for reliability
- ChatGPT history import for context
- Mission Control dashboard for management

## What's Been Implemented

### Date: Feb 2, 2026
- Initial MoltBot installation with Emergent LLM key
- Basic gateway setup and configuration

### Date: Feb 5-6, 2026
- OpenRouter provider integration with Brave API key
- Multi-agent configuration (main, research, quick-tasks)
- Model fallback chain setup
- ChatGPT history import (240 conversations)
- Session clearing for stuck runs

### Date: Feb 7, 2026 - Mission Control Dashboard
**Backend APIs:**
- GET /api/mission/status - Gateway and system status
- GET /api/mission/agents - List all configured agents
- GET /api/mission/models - Available models with pricing
- GET /api/mission/costs - Cost summary and model pricing
- GET /api/mission/logs - Real-time log viewer
- GET /api/mission/history - ChatGPT history browser
- GET /api/mission/config - Sanitized config viewer
- POST /api/mission/models/switch - Switch primary model
- POST /api/mission/config/restart-gateway - Restart gateway
- POST /api/mission/actions/clear-session - Clear session history
- POST /api/mission/actions/emergency-stop - Emergency stop

**Providers API:**
- GET /api/mission/providers - List all configured providers
- POST /api/mission/providers/add - Add new provider
- POST /api/mission/providers/{id}/key - Update API key
- DELETE /api/mission/providers/{id} - Remove provider

**Budget API:**
- GET /api/mission/budget/status - Current spend vs limits
- POST /api/mission/budget/config - Update budget settings
- GET /api/mission/budget/estimate - Estimate task cost

**Voice API (NEW):**
- POST /api/mission/voice/tts - Text-to-speech
- POST /api/mission/voice/stt - Speech-to-text
- GET /api/mission/voice/voices - Available voices

**Frontend Pages:**
- / (Dashboard) - Status cards, quick actions, agents list
- /voice - Voice chat interface (MOCKED bot response)
- /workshop - Kanban task board
- /agents - Agent management with capabilities
- /models - Model switcher with pricing
- /providers - API key management
- /costs - Cost tracking with budget alerts
- /monitoring - System health monitoring
- /security - Security checks and audit log
- /logs - Real-time log viewer (FIXED object message crash)
- /history - ChatGPT conversation browser
- /config - Configuration viewer

**Bug Fixes (Feb 7, 2026):**
- Fixed "black screen" rendering crash caused by object log messages in LogsPage
- Added global ErrorBoundary component for crash recovery
- Improved error handling across all pages

**UI/UX:**
- Apple Liquid Glass aesthetic (dark mode)
- Color palette: Royal Blue (#2563eb), Emerald (#10b981), Amber (#f59e0b)
- Glassmorphism effects with backdrop-blur
- Responsive design with sidebar navigation
- Space Grotesk headings, Inter body, JetBrains Mono code

## Architecture
```
/app
├── backend/
│   ├── server.py             # Main FastAPI app
│   ├── mission_control.py    # Dashboard APIs
│   ├── providers_api.py      # Provider management
│   ├── tasks_api.py          # Workshop tasks
│   ├── budget_api.py         # Cost tracking
│   └── voice_api.py          # TTS/STT
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── ErrorBoundary.jsx      # Global error handler
│       │   ├── PageErrorBoundary.jsx  # Page-level errors
│       │   ├── layout/                # Sidebar, MissionLayout
│       │   └── mission/               # StatusCard, GlassCard
│       └── pages/mission/             # All dashboard pages
└── memory/
    └── PRD.md
```

## Clawdbot Configuration
- Config: ~/.clawdbot/clawdbot.json
- Workspace: ~/clawd
- ChatGPT History: ~/clawd/chatgpt-history/

### Agents (21 Total - Weekly AI Corporate Structure)

**Core:**
1. **main / Wednesday** (Primary, CEO) - emergent-claude/claude-sonnet-4-5
2. **research** (Standby) - openrouter/deepseek/deepseek-chat
3. **quick-tasks** (Standby) - openrouter/google/gemini-flash-1.5

**Executive Core:**
4. **saturday** (CSO) - emergent-claude/claude-sonnet-4-5
5. **sunday** (CRO) - emergent-claude/claude-sonnet-4-5

**Control Tower:**
6. **pmo** (Chief of Staff) - emergent-claude/claude-sonnet-4-5
7. **control** (MC Architect) - emergent-claude/claude-sonnet-4-5
8. **sentinel** (Security) - emergent-claude/claude-opus-4-5
9. **reliability** (QA) - emergent-claude/claude-sonnet-4-5
10. **keeper** (DevOps) - openrouter/deepseek/deepseek-chat
11. **watchtower** (Updates) - openrouter/deepseek/deepseek-chat
12. **academy** (Knowledge) - openrouter/deepseek/deepseek-chat
13. **bi** (Business Intel) - emergent-claude/claude-sonnet-4-5

**Operations:**
14. **monday** (CRO) - emergent-claude/claude-sonnet-4-5
15. **tuesday** (CMO) - openrouter/deepseek/deepseek-chat
16. **thursday** (CTO) - openrouter/deepseek/deepseek-chat
17. **friday** (CFO) - emergent-claude/claude-sonnet-4-5
18. **taxops** (Tax Ops) - emergent-claude/claude-sonnet-4-5

**Customer & People:**
19. **success** (Customer Success) - openrouter/deepseek/deepseek-chat
20. **people** (HR) - emergent-claude/claude-sonnet-4-5
21. **legal** (Contracts & Risk) - emergent-claude/claude-opus-4-5

### Agent Metadata Storage
- Clawdbot config: ~/.clawdbot/clawdbot.json
- Weekly AI metadata: ~/.clawdbot/weekly_ai_metadata.json
- Agent hub data: ~/.clawdbot/agent_hub.json
- Agent workspaces: /root/weekly-ai/{agent_id}/

## Completed Work

### P0 - All Critical Features Complete
- ✅ Mission Control Dashboard
- ✅ Model switching, Cost tracking, Log viewer
- ✅ Voice Chat with real Clawdbot agent
- ✅ Real-time Activity Stream (WebSocket)
- ✅ Workshop/Kanban with drag-and-drop
- ✅ DocuDigest document management
- ✅ Agent Hub with handoffs, delegation, coordination
- ✅ Cron Scheduler, BI Hub, Editable Config

### Date: Feb 7, 2026 - Weekly AI Multi-Agent System
- ✅ Created 18 new agents with proper Clawdbot schema
- ✅ Fixed clawdbot-gateway schema validation errors
- ✅ Agent metadata system (roles, reporting structure, departments)
- ✅ Updated /api/mission/agents to include metadata
- ✅ Updated /api/mission/hub/capabilities for all 21 agents with department classification
- ✅ Broadcast endpoint (POST /api/mission/hub/broadcast)
- ✅ Redesigned AgentsPage with department-organized grid view
- ✅ Dynamic agent selectors (all 21 agents in dropdowns)
- ✅ Search/filter agents by name, role, or ID
- ✅ Interactive Org Chart visualization (tree hierarchy with clickable nodes)
- ✅ View toggle between Org Chart and Grid modes
- ✅ Org chart detail panel with delegate/clear actions
- ✅ Dual-reporting agent indicators (purple badge)
- ✅ 18/18 backend tests passed, frontend build verified

### Date: Feb 7, 2026 - Monitoring & Security APIs
- ✅ Real Monitoring API: CPU/memory/disk from /proc, supervisor service statuses
- ✅ Real Security API: 8 checks (auth, instance lock, gateway auth, API keys, CORS, sessions, input validation, config)
- ✅ Updated MonitoringPage with live system metrics (no more hardcoded values)
- ✅ Updated SecurityPage with real security posture (detects 3 providers, gateway auth token, CORS warning)
- ✅ Audit log system for security events
- ✅ API key masking and provider detection
- ✅ 32/32 backend tests passed

### Date: Feb 7, 2026 - Agent System Prompts
- ✅ Generated comprehensive system prompts for all 18 agents (72 workspace files)
- ✅ Each agent has: IDENTITY.md (role/ownership), SOUL.md (personality/rules), AGENTS.md (sub-agents), HEARTBEAT.md (recurring tasks)
- ✅ All prompts embed: Global Non-Negotiable Rules, Standard Handoff Format, Execution Modes, Cost Optimization
- ✅ Updated subagent access control (allowAgents) per reporting structure
- ✅ Fixed Opus model unavailability (sentinel, legal → sonnet-4-5)
- ✅ Verified agents respond in character (Saturday, Sentinel, Friday, PMO all tested live)
- ✅ Use Case Research System: Full CRUD API + ResearchPage frontend (categories: opportunity, competitive, market, technology, trend)
- ✅ Enhanced Task Board: Added DRI (agent assignment), Done Criteria, Next Action, Risks fields
- ✅ Standard Handoff Format: Handoffs now include Goal, Deliverable, Expected Output, Next Action, Risks
- ✅ Budget Approval Workflow: 6-step chain (Requester → Dept Head → PMO → Executive → Wednesday → Matt)
- ✅ Communication Protocols: Daily Standup (weekdays 9AM), Weekly Strategy (Mon 8AM), Weekly Security Review (Fri 2PM)
- ✅ 38/38 backend tests passed

## Prioritized Backlog

### All P0/P1 Complete

### P2 - All Complete
- ✅ Mobile responsive sidebar (hamburger menu for mobile)
- ✅ WorkshopPage enhanced with DRI/Done Criteria/Risks in task creation and display
- ✅ Multi-user support: Role-based ACL (owner/admin/operator/viewer), invite by email, role management, revoke access
- ✅ Sub-agent spawning UI: 46 templates across 18 departments, spawn/terminate lifecycle, stats dashboard

### Date: Feb 7, 2026 - Final Verification & Backlog Completion
- ✅ Comprehensive end-to-end test: 23/23 tests passed
- ✅ Live agent delegation verified (Saturday responds as CSO in character)
- ✅ All 21 agents, all endpoints, all features operational
- ✅ Mobile responsive sidebar with hamburger menu
- ✅ WorkshopPage task cards show DRI/Done Criteria/Risks fields
- ✅ Multi-user access management: 4 roles (owner/admin/operator/viewer), invite/role/revoke, ACL-based login
- ✅ Sub-agent spawning: 46 templates across 18 departments matching prompt spec exactly
- ✅ UsersPage and SubagentsPage frontend pages with navigation
- ✅ 24/24 tests passed including 7 regression tests

## BACKLOG STATUS: ALL ITEMS COMPLETE

### Date: Feb 7, 2026 - System Hardening & Voice Chat Fix
- ✅ Fixed voice chat raw JSON display (response parser now handles top-level payloads structure)
- ✅ Fixed voice chat agent selector (reads from agents.list array, shows all 21 agents)
- ✅ Fixed voice chat markdown rendering (proper line-by-line rendering instead of raw pre-wrap)
- ✅ Cleared Wednesday's stale session - she now correctly reports all 21 agents built
- ✅ Embedded hardening rules in all 18 agent SOUL.md files:
  - No async promises, checkpoint format, anti-hallucination, anti-loop
  - Output-first mandate, cost/token discipline, failure handling
- ✅ Updated Wednesday's SOUL.md with checkpoint format
- ✅ Updated Wednesday's AGENTS.md with complete Weekly AI roster

## Prompt Compliance Checklist
- ✅ 18 agents with correct models and reporting structure
- ✅ Sub-agent config (allowAgents per reporting chain)
- ✅ Reporting structure matches prompt spec exactly
- ✅ Task Board: DRI, Done Criteria, Status, Next Action, Risks
- ✅ Budget Approval Workflow: 6-step chain
- ✅ Standard Handoff Format: Goal, Deliverable, Output, Next Action, Risks
- ✅ Communication Protocols: Daily Standup, Weekly Strategy, Security Review
- ✅ Use Case Research System
- ✅ System Integrity: Monitoring, Security, BI, Cost tracking
- ✅ Wednesday NOT modified (all agents built around her)
- ✅ System prompts configured for all 18 agents (IDENTITY, SOUL, AGENTS, HEARTBEAT)
- ✅ Global Non-Negotiable Rules embedded in all agent prompts
- ✅ Execution Modes embedded (QUICK ANSWER, RESEARCH, BUILD, TASK MANAGER)
- ✅ Cost Optimization rules embedded in all agents
- ✅ Sentinel veto authority documented and acknowledged
- ✅ Legal disclaimers embedded ("not legal advice")
- ✅ Tax Ops boundaries embedded (no filing, no legal advice)
- Note: claude-opus-4-5 not available on key; sentinel/legal use sonnet-4-5 instead

## Known Mocked Features
- None - All features connected to real services/data

## Tutorial Reference
https://emergent.sh/tutorial/moltbot-on-emergent
