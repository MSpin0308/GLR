"""Sub-agent management API - View and spawn tactical bots per department"""

import os
import json
import logging
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger(__name__)

subagents_router = APIRouter(prefix="/api/mission/subagents")

CLAWDBOT_CONFIG = os.path.expanduser("~/.clawdbot/clawdbot.json")
METADATA_FILE = os.path.expanduser("~/.clawdbot/weekly_ai_metadata.json")
SUBAGENTS_FILE = os.path.expanduser("~/.clawdbot/subagents_registry.json")

# Defined sub-agent patterns per department from the prompt spec
SUBAGENT_TEMPLATES = {
    "thursday": [
        {"template_id": "developer", "name": "Developer Bot", "purpose": "Code generation, feature development", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "qa", "name": "QA Bot", "purpose": "Testing, validation, regression checks", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "integration", "name": "Integration Bot", "purpose": "API connections, third-party integrations", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "deployment", "name": "Deployment / Automation Bot", "purpose": "CI/CD, deployment scripts, automation", "recommended_model": "openrouter/deepseek/deepseek-chat"}
    ],
    "tuesday": [
        {"template_id": "content", "name": "Content Bot", "purpose": "Blog posts, articles, copy", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "social", "name": "Social Media Bot", "purpose": "Social posts, engagement, scheduling", "recommended_model": "openrouter/google/gemini-flash-1.5"},
        {"template_id": "seo", "name": "SEO Bot", "purpose": "Keyword research, optimization, meta tags", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "ads", "name": "Ads / Campaign Bot", "purpose": "Ad copy, campaign management, A/B testing", "recommended_model": "openrouter/deepseek/deepseek-chat"}
    ],
    "monday": [
        {"template_id": "outreach", "name": "Outreach Bot", "purpose": "Cold outreach, email sequences, prospecting", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "followup", "name": "Follow-up Bot", "purpose": "Deal follow-ups, reminders, check-ins", "recommended_model": "openrouter/google/gemini-flash-1.5"},
        {"template_id": "proposal", "name": "Proposal / Closing Bot", "purpose": "Proposals, pricing docs, closing materials", "recommended_model": "emergent-claude/claude-sonnet-4-5"}
    ],
    "friday": [
        {"template_id": "bookkeeping", "name": "Bookkeeping Bot", "purpose": "Transaction categorization, reconciliation", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "reporting", "name": "Reporting Bot", "purpose": "Financial reports, dashboards, summaries", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "taxops_bot", "name": "Tax Ops Bot", "purpose": "Tax-aware categorization, deduction tracking", "recommended_model": "emergent-claude/claude-sonnet-4-5"}
    ],
    "sentinel": [
        {"template_id": "audit", "name": "Audit Bot", "purpose": "Security audits, access reviews, compliance checks", "recommended_model": "emergent-claude/claude-sonnet-4-5"},
        {"template_id": "monitoring_bot", "name": "Monitoring Bot", "purpose": "Threat detection, anomaly monitoring", "recommended_model": "openrouter/deepseek/deepseek-chat"}
    ],
    "keeper": [
        {"template_id": "health_monitor", "name": "Health Monitoring Bot", "purpose": "Uptime checks, service health, alerting", "recommended_model": "openrouter/google/gemini-flash-1.5"},
        {"template_id": "backup_recovery", "name": "Backup & Recovery Bot", "purpose": "Backup scheduling, disaster recovery, rollbacks", "recommended_model": "openrouter/deepseek/deepseek-chat"}
    ],
    "success": [
        {"template_id": "onboarding", "name": "Onboarding Bot", "purpose": "Customer onboarding, setup guides", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "support", "name": "Support Bot", "purpose": "Ticket triage, FAQ responses", "recommended_model": "openrouter/google/gemini-flash-1.5"},
        {"template_id": "retention", "name": "Retention Bot", "purpose": "Churn prevention, engagement campaigns", "recommended_model": "openrouter/deepseek/deepseek-chat"}
    ],
    "people": [
        {"template_id": "recruiting", "name": "Recruiting Bot", "purpose": "Job descriptions, candidate screening", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "onboarding_hr", "name": "HR Onboarding Bot", "purpose": "Employee onboarding, SOP distribution", "recommended_model": "openrouter/google/gemini-flash-1.5"},
        {"template_id": "performance", "name": "Performance Tracking Bot", "purpose": "Reviews, feedback collection, scorecards", "recommended_model": "openrouter/deepseek/deepseek-chat"}
    ],
    "legal": [
        {"template_id": "contract_analysis", "name": "Contract Analysis Bot", "purpose": "Redline reviews, clause analysis", "recommended_model": "emergent-claude/claude-sonnet-4-5"},
        {"template_id": "risk_assessment", "name": "Risk Assessment Bot", "purpose": "Risk identification, mitigation suggestions", "recommended_model": "emergent-claude/claude-sonnet-4-5"}
    ],
    "bi": [
        {"template_id": "analysis", "name": "Analysis Bot", "purpose": "Data analysis, trend identification", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "reporting_bi", "name": "BI Reporting Bot", "purpose": "Dashboards, scorecards, metric reports", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "visualization", "name": "Data Visualization Bot", "purpose": "Charts, graphs, visual data representation", "recommended_model": "openrouter/google/gemini-flash-1.5"}
    ],
    "taxops": [
        {"template_id": "categorization", "name": "Categorization Bot", "purpose": "Tax-aware expense categorization", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "tracking", "name": "Deduction Tracking Bot", "purpose": "Track deductible expenses", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "modeling", "name": "Tax Modeling Bot", "purpose": "Estimated tax calculations, scenario modeling", "recommended_model": "emergent-claude/claude-sonnet-4-5"}
    ],
    "academy": [
        {"template_id": "documentation", "name": "Documentation Bot", "purpose": "SOP creation, playbook writing", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "training", "name": "Training Bot", "purpose": "Training materials, onboarding guides", "recommended_model": "openrouter/google/gemini-flash-1.5"}
    ],
    "watchtower": [
        {"template_id": "vendor_tracker", "name": "Vendor Tracking Bot", "purpose": "Monitor vendor updates, pricing changes", "recommended_model": "openrouter/google/gemini-flash-1.5"},
        {"template_id": "model_monitor", "name": "Model Monitor Bot", "purpose": "Track model releases, capability changes", "recommended_model": "openrouter/google/gemini-flash-1.5"}
    ],
    "saturday": [
        {"template_id": "market_research", "name": "Market Research Bot", "purpose": "Market analysis, sizing, trends", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "competitive_intel", "name": "Competitive Intel Bot", "purpose": "Competitor tracking, SWOT analysis", "recommended_model": "openrouter/deepseek/deepseek-chat"}
    ],
    "sunday": [
        {"template_id": "mvp_builder", "name": "MVP Builder Bot", "purpose": "Rapid prototyping, quick builds", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "testing_bot", "name": "Experiment Testing Bot", "purpose": "A/B tests, validation, data collection", "recommended_model": "openrouter/google/gemini-flash-1.5"}
    ],
    "pmo": [
        {"template_id": "task_tracker", "name": "Task Tracking Bot", "purpose": "Overdue detection, status aggregation", "recommended_model": "openrouter/google/gemini-flash-1.5"},
        {"template_id": "coordination", "name": "Coordination Bot", "purpose": "Cross-team handoff facilitation", "recommended_model": "openrouter/deepseek/deepseek-chat"}
    ],
    "control": [
        {"template_id": "ui_design", "name": "UI Design Bot", "purpose": "Dashboard mockups, UX proposals", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "workflow_opt", "name": "Workflow Optimization Bot", "purpose": "Process improvement, approval flow design", "recommended_model": "openrouter/deepseek/deepseek-chat"}
    ],
    "reliability": [
        {"template_id": "qa_bot", "name": "QA Bot", "purpose": "Test case creation, regression testing", "recommended_model": "openrouter/deepseek/deepseek-chat"},
        {"template_id": "validation", "name": "Validation Bot", "purpose": "Output validation, quality scoring", "recommended_model": "openrouter/google/gemini-flash-1.5"}
    ]
}


def _load_registry():
    if not os.path.exists(SUBAGENTS_FILE):
        return {"spawned": []}
    try:
        with open(SUBAGENTS_FILE, 'r') as f:
            return json.load(f)
    except:
        return {"spawned": []}


def _save_registry(data):
    os.makedirs(os.path.dirname(SUBAGENTS_FILE), exist_ok=True)
    with open(SUBAGENTS_FILE, 'w') as f:
        json.dump(data, f, indent=2)


@subagents_router.get("/templates")
async def get_subagent_templates(parent_agent: Optional[str] = None):
    """Get available sub-agent templates, optionally filtered by parent"""
    if parent_agent:
        templates = SUBAGENT_TEMPLATES.get(parent_agent, [])
        return {"parent": parent_agent, "templates": templates, "count": len(templates)}

    all_templates = {}
    total = 0
    for agent_id, templates in SUBAGENT_TEMPLATES.items():
        all_templates[agent_id] = templates
        total += len(templates)
    return {"templates": all_templates, "total": total}


@subagents_router.get("/spawned")
async def get_spawned_subagents(parent: Optional[str] = None):
    """Get list of spawned sub-agents"""
    registry = _load_registry()
    spawned = registry.get("spawned", [])
    if parent:
        spawned = [s for s in spawned if s.get("parent") == parent]
    return {"spawned": spawned, "total": len(spawned)}


class SpawnRequest(BaseModel):
    parent_agent: str
    template_id: str
    task: Optional[str] = None


@subagents_router.post("/spawn")
async def spawn_subagent(req: SpawnRequest):
    """Spawn a sub-agent from a template"""
    templates = SUBAGENT_TEMPLATES.get(req.parent_agent, [])
    template = next((t for t in templates if t["template_id"] == req.template_id), None)
    if not template:
        raise HTTPException(status_code=404, detail=f"Template '{req.template_id}' not found for agent '{req.parent_agent}'")

    registry = _load_registry()
    entry = {
        "id": f"sub_{int(datetime.now().timestamp() * 1000)}",
        "parent": req.parent_agent,
        "template_id": req.template_id,
        "name": template["name"],
        "purpose": template["purpose"],
        "model": template["recommended_model"],
        "status": "active",
        "task": req.task,
        "spawned_at": datetime.now(timezone.utc).isoformat()
    }
    registry["spawned"].append(entry)
    _save_registry(registry)
    return {"ok": True, "subagent": entry}


@subagents_router.delete("/spawned/{subagent_id}")
async def terminate_subagent(subagent_id: str):
    """Terminate a spawned sub-agent"""
    registry = _load_registry()
    original = len(registry.get("spawned", []))
    registry["spawned"] = [s for s in registry.get("spawned", []) if s.get("id") != subagent_id]
    if len(registry["spawned"]) == original:
        raise HTTPException(status_code=404, detail="Sub-agent not found")
    _save_registry(registry)
    return {"ok": True}


@subagents_router.get("/stats")
async def get_subagent_stats():
    """Get sub-agent statistics"""
    registry = _load_registry()
    spawned = registry.get("spawned", [])

    by_parent = {}
    by_model = {}
    for s in spawned:
        p = s.get("parent", "unknown")
        by_parent[p] = by_parent.get(p, 0) + 1
        m = s.get("model", "unknown").split("/")[-1]
        by_model[m] = by_model.get(m, 0) + 1

    total_templates = sum(len(t) for t in SUBAGENT_TEMPLATES.values())

    return {
        "total_spawned": len(spawned),
        "total_templates": total_templates,
        "departments_with_templates": len(SUBAGENT_TEMPLATES),
        "by_parent": by_parent,
        "by_model": by_model
    }
