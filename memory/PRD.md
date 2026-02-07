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

### Agents
1. **main** (Primary) - emergent-claude/claude-sonnet-4-5
2. **research** (Standby) - openrouter/deepseek/deepseek-chat
3. **quick-tasks** (Standby) - openrouter/google/gemini-flash-1.5

### Fallback Chain
1. openrouter/anthropic/claude-3.5-sonnet
2. openrouter/deepseek/deepseek-chat
3. openrouter/google/gemini-flash-1.5

## Prioritized Backlog

### P0 (Critical) - COMPLETED
- ✅ Mission Control Dashboard
- ✅ Model switching
- ✅ Cost tracking
- ✅ Log viewer (fixed crash bug)
- ✅ Error boundaries for stability
- ✅ Voice TTS/STT API
- ✅ Voice Chat connected to real Clawdbot agent
- ✅ Editable Config page
- ✅ Voice Chat microphone recording (browser compatible)
- ✅ Real-time Activity Stream (WebSocket + HTTP fallback)
- ✅ Workshop/Kanban with drag-and-drop
- ✅ Per-task cost estimation
- ✅ DocuDigest document management system

### P1 (High Priority) - COMPLETED
All P1 items completed!

### P2 (Medium Priority) - COMPLETED
- ✅ Agent Hub: Agent-to-agent coordination with handoffs
- ✅ Cron Scheduler: Schedule recurring tasks with presets
- ✅ Business Intelligence Hub: Analytics and insights

### All Features Complete! 🎉

### P2 (Medium Priority)
- [ ] DocuDigest document processing
- [ ] Agent Hub: Agent-to-agent chat coordination
- [ ] Cron job scheduler UI
- [ ] Advanced analytics dashboard
- [ ] Real-time activity stream

### P3 (Nice to Have)
- [ ] Use Case Research System (Twitter scanning)
- [ ] Business Intelligence Hub
- [ ] Multi-user support
- [ ] Mobile responsive optimization
- [ ] Export/import configuration

## Known Mocked Features
- None - All features are now connected to real services

## Tutorial Reference
https://emergent.sh/tutorial/moltbot-on-emergent
