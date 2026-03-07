"""Agent Management API — Controls agents, models, cron jobs, and API keys.
Reads from OpenClaw config and provides admin UI endpoints."""

import os
import json
import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, HTTPException

logger = logging.getLogger(__name__)

agent_mgmt_api = APIRouter(prefix="/api/glrs/agent-mgmt")

OPENCLAW_CONFIG = os.path.expanduser("~/.openclaw/openclaw.json")
CRON_JOBS_FILE = os.path.expanduser("~/.openclaw/cron_jobs.json")
API_KEYS_FILE = os.path.expanduser("~/.openclaw/api_keys.json")


def _load_openclaw_config():
    if os.path.exists(OPENCLAW_CONFIG):
        with open(OPENCLAW_CONFIG) as f:
            return json.load(f)
    return {}


def _save_openclaw_config(config):
    with open(OPENCLAW_CONFIG, 'w') as f:
        json.dump(config, f, indent=2)


# ============================================================
# AGENT LIST & MANAGEMENT
# ============================================================

# Full agent registry with roles
AGENT_REGISTRY = {
    "main": {"display": "Wednesday", "role": "Managing Partner & Chief Coordinator", "tier": "premium", "category": "leadership"},
    "research": {"display": "Research", "role": "Intelligence & OSINT Research", "tier": "standard", "category": "intelligence"},
    "quicktasks": {"display": "Quick Tasks", "role": "Rapid Task Execution", "tier": "economy", "category": "operations"},
    "saturday": {"display": "Saturday", "role": "Weekend Operations & Monitoring", "tier": "economy", "category": "operations"},
    "sunday": {"display": "Sunday", "role": "Weekly Planning & Review", "tier": "economy", "category": "operations"},
    "pmo": {"display": "PMO", "role": "Project Management & Tracking", "tier": "standard", "category": "operations"},
    "control": {"display": "Control", "role": "Mission Control & System Oversight", "tier": "standard", "category": "system"},
    "sentinel": {"display": "Sentinel", "role": "Security & Compliance Monitoring", "tier": "premium", "category": "system"},
    "reliability": {"display": "Reliability", "role": "System Reliability & Uptime", "tier": "economy", "category": "system"},
    "keeper": {"display": "Keeper", "role": "Financial Record Keeping", "tier": "standard", "category": "finance"},
    "watchtower": {"display": "Watchtower", "role": "Threat Detection & Monitoring", "tier": "standard", "category": "system"},
    "academy": {"display": "Academy", "role": "Training & Knowledge Base", "tier": "economy", "category": "knowledge"},
    "bi": {"display": "BI", "role": "Business Intelligence & Analytics", "tier": "standard", "category": "analytics"},
    "monday": {"display": "Monday", "role": "Week Start Planning", "tier": "economy", "category": "operations"},
    "tuesday": {"display": "Tuesday", "role": "Client Outreach & Follow-up", "tier": "economy", "category": "marketing"},
    "wednesday_day": {"display": "Wednesday (Day Ops)", "role": "Mid-week Operations", "tier": "economy", "category": "operations"},
    "thursday": {"display": "Thursday", "role": "Review & Quality Control", "tier": "economy", "category": "operations"},
    "friday": {"display": "Friday", "role": "Week-end Reporting & Wrap-up", "tier": "premium", "category": "operations"},
    "taxops": {"display": "Tax Ops", "role": "Tax Compliance & 1099 Management", "tier": "standard", "category": "finance"},
    "success": {"display": "Success", "role": "Client Success & Retention", "tier": "standard", "category": "marketing"},
    "people": {"display": "People", "role": "HR & Team Management", "tier": "economy", "category": "operations"},
    "legal": {"display": "Legal", "role": "Legal Research & Compliance", "tier": "premium", "category": "legal"},
    "router": {"display": "Router", "role": "Message Routing & Dispatch", "tier": "economy", "category": "system"},
    "vault": {"display": "Vault", "role": "Secure Data & Document Storage", "tier": "standard", "category": "system"},
    "courtops": {"display": "CourtOps", "role": "Court Operations & Form Filing", "tier": "standard", "category": "legal"},
    "enforcementplanner": {"display": "EnforcementPlanner", "role": "Enforcement Strategy Planning", "tier": "standard", "category": "legal"},
    "docforge": {"display": "DocForge", "role": "Document Generation & Formatting", "tier": "standard", "category": "legal"},
    "collectionsops": {"display": "CollectionsOps", "role": "Collections Operations & Tracking", "tier": "standard", "category": "operations"},
}

MODEL_TIERS = {
    "premium": {"models": ["anthropic/claude-sonnet-4-5", "anthropic/claude-opus-4-5"], "description": "Premium — complex reasoning, legal analysis"},
    "standard": {"models": ["deepseek/deepseek-chat", "google/gemini-2.5-flash"], "description": "Standard — general tasks, research"},
    "economy": {"models": ["deepseek/deepseek-chat", "anthropic/claude-haiku-4-5"], "description": "Economy — simple tasks, monitoring"},
}

AVAILABLE_MODELS = [
    {"id": "anthropic/claude-sonnet-4-5", "name": "Claude Sonnet 4.5", "cost_input": 0.003, "cost_output": 0.015, "tier": "premium"},
    {"id": "anthropic/claude-opus-4-5", "name": "Claude Opus 4.5", "cost_input": 0.015, "cost_output": 0.075, "tier": "premium"},
    {"id": "anthropic/claude-haiku-4-5", "name": "Claude Haiku 4.5", "cost_input": 0.0008, "cost_output": 0.004, "tier": "economy"},
    {"id": "deepseek/deepseek-chat", "name": "DeepSeek Chat", "cost_input": 0.00014, "cost_output": 0.00028, "tier": "economy"},
    {"id": "google/gemini-2.5-flash", "name": "Gemini 2.5 Flash", "cost_input": 0.00015, "cost_output": 0.0006, "tier": "standard"},
    {"id": "google/gemini-2.5-pro", "name": "Gemini 2.5 Pro", "cost_input": 0.00125, "cost_output": 0.005, "tier": "standard"},
    {"id": "openai/gpt-4o", "name": "GPT-4o", "cost_input": 0.0025, "cost_output": 0.01, "tier": "premium"},
    {"id": "openai/gpt-4o-mini", "name": "GPT-4o Mini", "cost_input": 0.00015, "cost_output": 0.0006, "tier": "economy"},
]


@agent_mgmt_api.get("/agents")
async def list_agents():
    """Get all agents with their current config, model, and role"""
    config = _load_openclaw_config()
    agents_config = config.get("agents", {})

    # Get default model
    defaults = agents_config.get("defaults", {})
    default_model = "deepseek/deepseek-chat"
    if isinstance(defaults.get("model"), dict):
        default_model = defaults["model"].get("primary", default_model)
    elif isinstance(defaults.get("model"), str):
        default_model = defaults["model"]
    default_model = default_model.replace("openrouter/", "")

    agents = []
    for agent_id, reg in AGENT_REGISTRY.items():
        agent_config = agents_config.get(agent_id, {})
        model = default_model
        if isinstance(agent_config.get("model"), str):
            model = agent_config["model"].replace("openrouter/", "")
        elif isinstance(agent_config.get("model"), dict):
            model = agent_config["model"].get("primary", default_model).replace("openrouter/", "")

        agents.append({
            "id": agent_id,
            "display_name": reg["display"],
            "role": reg["role"],
            "model": model,
            "tier": reg["tier"],
            "category": reg["category"],
        })

    return {"agents": agents, "total": len(agents), "default_model": default_model}


@agent_mgmt_api.patch("/agents/{agent_id}/model")
async def update_agent_model(agent_id: str, model_id: str):
    """Change the model for a specific agent"""
    if agent_id not in AGENT_REGISTRY:
        raise HTTPException(status_code=404, detail=f"Agent '{agent_id}' not found")

    config = _load_openclaw_config()
    if "agents" not in config:
        config["agents"] = {}
    if agent_id not in config["agents"]:
        config["agents"][agent_id] = {}
    config["agents"][agent_id]["model"] = f"openrouter/{model_id}"
    _save_openclaw_config(config)

    return {"ok": True, "agent": agent_id, "model": model_id}


@agent_mgmt_api.get("/models")
async def list_available_models():
    """Get all available models from OpenRouter"""
    return {"models": AVAILABLE_MODELS, "tiers": MODEL_TIERS}


# ============================================================
# CRON JOBS MANAGEMENT
# ============================================================

def _load_cron_jobs():
    if os.path.exists(CRON_JOBS_FILE):
        with open(CRON_JOBS_FILE) as f:
            return json.load(f)
    return []


def _save_cron_jobs(jobs):
    with open(CRON_JOBS_FILE, 'w') as f:
        json.dump(jobs, f, indent=2)


# Default cron jobs
DEFAULT_CRON_JOBS = [
    {"id": "research_queue", "name": "Research Queue Agent", "agent": "research",
     "schedule": "every_4_hours", "endpoint": "/api/glrs/scheduler/run/research-next",
     "description": "Pick up next unmapped enforcement method and research state statutes",
     "enabled": False, "last_run": None, "last_result": None},
    {"id": "deadline_check", "name": "Deadline Monitor", "agent": "control",
     "schedule": "daily_8am", "endpoint": "/api/glrs/scheduler/run/deadline-check",
     "description": "Scan all active enforcement workflows for approaching deadlines",
     "enabled": False, "last_run": None, "last_result": None},
    {"id": "osint_auto_search", "name": "OSINT Auto-Search", "agent": "research",
     "schedule": "on_new_case", "endpoint": "/api/glrs/intelligence/gap-analysis",
     "description": "Automatically run OSINT search when new case is activated",
     "enabled": False, "last_run": None, "last_result": None},
    {"id": "blog_writer", "name": "Blog Content Writer", "agent": "academy",
     "schedule": "weekly_monday", "endpoint": "/api/bridge/chat",
     "description": "Generate SEO-optimized blog posts about judgment recovery topics",
     "enabled": False, "last_run": None, "last_result": None},
    {"id": "lead_followup", "name": "Lead Follow-up", "agent": "success",
     "schedule": "daily_10am", "endpoint": "/api/data/email/queue",
     "description": "Check for stale leads and draft follow-up emails",
     "enabled": False, "last_run": None, "last_result": None},
    {"id": "model_optimizer", "name": "Model Cost Optimizer", "agent": "bi",
     "schedule": "weekly_sunday", "endpoint": "/api/glrs/agent-mgmt/agents",
     "description": "Analyze token costs per agent and suggest more cost-effective models",
     "enabled": False, "last_run": None, "last_result": None},
    {"id": "seo_audit", "name": "SEO/GEO Audit", "agent": "academy",
     "schedule": "weekly_wednesday", "endpoint": "/api/bridge/chat",
     "description": "Audit public pages for SEO and Generative Engine Optimization compliance",
     "enabled": False, "last_run": None, "last_result": None},
]


@agent_mgmt_api.get("/cron-jobs")
async def list_cron_jobs():
    """Get all configured cron jobs"""
    jobs = _load_cron_jobs()
    if not jobs:
        jobs = DEFAULT_CRON_JOBS
        _save_cron_jobs(jobs)
    return {"jobs": jobs, "total": len(jobs)}


@agent_mgmt_api.patch("/cron-jobs/{job_id}")
async def update_cron_job(job_id: str, updates: dict):
    """Enable/disable or update a cron job"""
    jobs = _load_cron_jobs()
    if not jobs:
        jobs = DEFAULT_CRON_JOBS

    job = next((j for j in jobs if j["id"] == job_id), None)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job '{job_id}' not found")

    for key in ["enabled", "schedule", "agent", "description"]:
        if key in updates:
            job[key] = updates[key]

    _save_cron_jobs(jobs)
    return {"ok": True, "job": job}


@agent_mgmt_api.post("/cron-jobs/{job_id}/run")
async def run_cron_job(job_id: str):
    """Manually trigger a cron job"""
    jobs = _load_cron_jobs()
    if not jobs:
        jobs = DEFAULT_CRON_JOBS

    job = next((j for j in jobs if j["id"] == job_id), None)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job '{job_id}' not found")

    import httpx
    now = datetime.now(timezone.utc).isoformat()
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(f"http://localhost:8001{job['endpoint']}",
                                     json={"trigger": "manual", "job_id": job_id})
            result = resp.json() if resp.status_code == 200 else {"error": resp.text[:200]}
    except Exception as e:
        result = {"error": str(e)}

    job["last_run"] = now
    job["last_result"] = "success" if "error" not in result else "error"
    _save_cron_jobs(jobs)

    return {"ok": True, "job_id": job_id, "result": result, "ran_at": now}


@agent_mgmt_api.post("/cron-jobs")
async def create_cron_job(job: dict):
    """Create a new cron job"""
    jobs = _load_cron_jobs()
    if not jobs:
        jobs = DEFAULT_CRON_JOBS

    import hashlib
    job_id = job.get("id") or hashlib.md5(f"cron_{job.get('name','')}{datetime.now()}".encode()).hexdigest()[:12]
    new_job = {
        "id": job_id,
        "name": job.get("name", "Custom Job"),
        "agent": job.get("agent", "main"),
        "schedule": job.get("schedule", "manual"),
        "endpoint": job.get("endpoint", "/api/bridge/chat"),
        "description": job.get("description", ""),
        "enabled": job.get("enabled", False),
        "last_run": None,
        "last_result": None,
    }
    jobs.append(new_job)
    _save_cron_jobs(jobs)
    return {"ok": True, "job": new_job}


# ============================================================
# API KEYS MANAGEMENT (Business APIs)
# ============================================================

def _load_api_keys():
    if os.path.exists(API_KEYS_FILE):
        with open(API_KEYS_FILE) as f:
            return json.load(f)
    return {}


def _save_api_keys(keys):
    os.makedirs(os.path.dirname(API_KEYS_FILE), exist_ok=True)
    with open(API_KEYS_FILE, 'w') as f:
        json.dump(keys, f, indent=2)


BUSINESS_API_DEFINITIONS = {
    "stripe": {"name": "Stripe", "category": "payments", "description": "Payment processing for client payments and payouts",
               "required_keys": ["secret_key", "publishable_key"], "status": "not_connected", "docs_url": "https://stripe.com/docs/api"},
    "sendgrid": {"name": "SendGrid", "category": "email", "description": "Email delivery for lead invitations, notifications, campaigns",
                 "required_keys": ["api_key"], "status": "not_connected", "docs_url": "https://docs.sendgrid.com/"},
    "resend": {"name": "Resend", "category": "email", "description": "Alternative email service",
               "required_keys": ["api_key"], "status": "not_connected", "docs_url": "https://resend.com/docs"},
    "pacer": {"name": "PACER", "category": "legal", "description": "Federal bankruptcy court search",
              "required_keys": ["username", "password"], "status": "connected", "docs_url": "https://pacer.uscourts.gov/"},
    "tracers": {"name": "Tracers / TLO", "category": "intelligence", "description": "Skip tracing and identity verification",
                "required_keys": ["api_key", "account_id"], "status": "not_connected", "docs_url": "https://tracers.com/"},
    "lexisnexis": {"name": "LexisNexis", "category": "intelligence", "description": "Comprehensive people/asset search",
                   "required_keys": ["api_key"], "status": "not_connected", "docs_url": "https://www.lexisnexis.com/"},
    "work_number": {"name": "The Work Number (Equifax)", "category": "intelligence", "description": "Employment and income verification",
                    "required_keys": ["subscriber_code", "password"], "status": "not_connected", "docs_url": "https://theworknumber.com/"},
    "proof": {"name": "Proof.com", "category": "legal", "description": "Remote online notarization",
              "required_keys": ["api_key"], "status": "not_connected", "docs_url": "https://proof.com/"},
}


@agent_mgmt_api.get("/business-apis")
async def list_business_apis():
    """Get all business API integrations with status"""
    saved_keys = _load_api_keys()
    apis = []
    for api_id, defn in BUSINESS_API_DEFINITIONS.items():
        keys = saved_keys.get(api_id, {})
        has_keys = all(keys.get(k) for k in defn["required_keys"])
        apis.append({
            "id": api_id,
            **defn,
            "status": "connected" if has_keys else defn.get("status", "not_connected"),
            "keys_configured": list(keys.keys()),
            "keys_needed": defn["required_keys"],
        })
    return {"apis": apis, "total": len(apis), "connected": sum(1 for a in apis if a["status"] == "connected")}


@agent_mgmt_api.post("/business-apis/{api_id}/keys")
async def save_api_keys(api_id: str, keys: dict):
    """Save API keys for a business integration"""
    if api_id not in BUSINESS_API_DEFINITIONS:
        raise HTTPException(status_code=404, detail=f"API '{api_id}' not found")
    saved = _load_api_keys()
    saved[api_id] = {**saved.get(api_id, {}), **keys, "updated_at": datetime.now(timezone.utc).isoformat()}
    _save_api_keys(saved)
    return {"ok": True, "api": api_id, "keys_saved": list(keys.keys())}


@agent_mgmt_api.get("/agent-apis")
async def list_agent_apis():
    """Get agent-specific API configuration (OpenRouter, models, etc.)"""
    config = _load_openclaw_config()
    providers = config.get("models", {}).get("providers", {})

    agent_apis = []
    for pname, pconfig in providers.items():
        models = pconfig.get("models", [])
        agent_apis.append({
            "id": pname,
            "name": pname.title(),
            "base_url": pconfig.get("baseUrl", ""),
            "has_key": bool(pconfig.get("apiKey")),
            "key_preview": pconfig.get("apiKey", "")[:8] + "..." if pconfig.get("apiKey") else "",
            "models_count": len(models),
            "models": [{"id": m.get("id", "?"), "name": m.get("name", "?"),
                        "cost_input": m.get("cost", {}).get("input", 0),
                        "cost_output": m.get("cost", {}).get("output", 0)}
                       for m in models[:10]],
        })

    return {"providers": agent_apis, "total": len(agent_apis)}
