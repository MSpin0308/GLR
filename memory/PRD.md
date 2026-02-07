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
**Backend API (/app/backend/mission_control.py):**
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

**Providers API (/app/backend/providers_api.py):**
- GET /api/mission/providers - List all configured providers with API key status
- POST /api/mission/providers/add - Add new provider (OpenRouter, Anthropic, OpenAI, Google)
- POST /api/mission/providers/{id}/key - Update API key for provider
- DELETE /api/mission/providers/{id} - Remove provider

**Frontend Pages:**
- / (Dashboard) - Status cards, quick actions, agents list
- /agents - Agent management with clear session
- /models - Model switcher with pricing info
- /providers - **NEW** API key and provider management
- /costs - Cost tracking and optimization tips
- /logs - Real-time log viewer with filters
- /history - ChatGPT conversation browser with search
- /config - Configuration viewer

**UI/UX:**
- Apple Liquid Glass aesthetic (dark mode)
- Color palette: Royal Blue (#2563eb), Emerald (#10b981), Amber (#f59e0b)
- Glassmorphism effects with backdrop-blur
- Responsive design with sidebar navigation
- Space Grotesk headings, Inter body, JetBrains Mono code
- User profile in sidebar with logout
- OpenClaw Control UI access button

## Architecture
```
/app
├── backend/
│   ├── server.py         # Main FastAPI app with OpenClaw proxy
│   ├── mission_control.py # Mission Control API endpoints
│   └── ...
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── Sidebar.jsx
│   │   │   │   └── MissionLayout.jsx
│   │   │   └── mission/
│   │   │       ├── StatusCard.jsx
│   │   │       └── GlassCard.jsx
│   │   └── pages/mission/
│   │       ├── DashboardPage.jsx
│   │       ├── AgentsPage.jsx
│   │       ├── ModelsPage.jsx
│   │       ├── CostsPage.jsx
│   │       ├── LogsPage.jsx
│   │       ├── HistoryPage.jsx
│   │       └── ConfigPage.jsx
│   └── ...
└── memory/
    └── PRD.md
```

## Clawdbot Configuration
- Config: ~/.clawdbot/clawdbot.json
- Workspace: ~/clawd
- ChatGPT History: ~/clawd/chatgpt-history/

### Agents
1. **main** (Primary) - emergent-claude/claude-sonnet-4-5
2. **research** (Standby) - openrouter/deepseek/deepseek-chat
3. **quick-tasks** (Standby) - openrouter/google/gemini-flash-1.5

### Fallback Chain
1. openrouter/anthropic/claude-3.5-sonnet
2. openrouter/deepseek/deepseek-chat
3. openrouter/google/gemini-flash-1.5

## Prioritized Backlog

### P0 (Critical)
- ✅ Mission Control Dashboard
- ✅ Model switching
- ✅ Cost tracking
- ✅ Log viewer

### P1 (High Priority)
- [ ] Real-time WebSocket updates for status
- [ ] Budget alerts and spending caps
- [ ] Per-task cost estimation

### P2 (Medium Priority)
- [ ] DocuDigest document processing
- [ ] Cron job scheduler UI
- [ ] Advanced analytics dashboard
- [ ] The Architect sub-agent for system audits

### P3 (Nice to Have)
- [ ] Multi-user support
- [ ] Dark/light theme toggle
- [ ] Mobile responsive optimization
- [ ] Export/import configuration

## Next Tasks
1. Add real-time WebSocket updates to dashboard
2. Implement budget alerts in costs page
3. Add task queue/workshop kanban view
4. Build DocuDigest document processing

## Tutorial Reference
https://emergent.sh/tutorial/moltbot-on-emergent
