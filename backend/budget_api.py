"""Budget alerts and cost tracking API"""

import os
import json
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

# Configuration paths
CONFIG_DIR = os.path.expanduser("~/.clawdbot")
BUDGET_FILE = os.path.join(CONFIG_DIR, "budget.json")
USAGE_FILE = os.path.join(CONFIG_DIR, "usage.json")

budget_router = APIRouter(prefix="/api/mission/budget")


class BudgetConfig(BaseModel):
    daily_limit: float = 10.0
    weekly_limit: float = 50.0
    monthly_limit: float = 200.0
    alert_threshold: float = 0.8  # Alert at 80% of limit
    auto_pause: bool = False  # Pause agent when limit reached
    notifications: bool = True


class UsageEntry(BaseModel):
    timestamp: str
    model: str
    input_tokens: int
    output_tokens: int
    cost: float
    task_id: Optional[str] = None


def load_budget_config() -> dict:
    """Load budget configuration"""
    if not os.path.exists(BUDGET_FILE):
        return BudgetConfig().model_dump()
    try:
        with open(BUDGET_FILE, 'r') as f:
            return json.load(f)
    except:
        return BudgetConfig().model_dump()


def save_budget_config(config: dict):
    """Save budget configuration"""
    os.makedirs(CONFIG_DIR, exist_ok=True)
    with open(BUDGET_FILE, 'w') as f:
        json.dump(config, f, indent=2)


def load_usage() -> List[dict]:
    """Load usage history"""
    if not os.path.exists(USAGE_FILE):
        return []
    try:
        with open(USAGE_FILE, 'r') as f:
            return json.load(f)
    except:
        return []


def save_usage(usage: List[dict]):
    """Save usage history"""
    os.makedirs(CONFIG_DIR, exist_ok=True)
    with open(USAGE_FILE, 'w') as f:
        json.dump(usage, f, indent=2)


def calculate_usage_for_period(usage: List[dict], hours: int) -> Dict[str, Any]:
    """Calculate usage for a time period"""
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    
    period_usage = []
    for entry in usage:
        try:
            entry_time = datetime.fromisoformat(entry['timestamp'].replace('Z', '+00:00'))
            if entry_time >= cutoff:
                period_usage.append(entry)
        except:
            pass
    
    total_cost = sum(e.get('cost', 0) for e in period_usage)
    total_input = sum(e.get('input_tokens', 0) for e in period_usage)
    total_output = sum(e.get('output_tokens', 0) for e in period_usage)
    
    by_model = {}
    for entry in period_usage:
        model = entry.get('model', 'unknown')
        if model not in by_model:
            by_model[model] = {'cost': 0, 'input_tokens': 0, 'output_tokens': 0, 'calls': 0}
        by_model[model]['cost'] += entry.get('cost', 0)
        by_model[model]['input_tokens'] += entry.get('input_tokens', 0)
        by_model[model]['output_tokens'] += entry.get('output_tokens', 0)
        by_model[model]['calls'] += 1
    
    return {
        'total_cost': round(total_cost, 4),
        'total_input_tokens': total_input,
        'total_output_tokens': total_output,
        'calls': len(period_usage),
        'by_model': by_model
    }


@budget_router.get("/config")
async def get_budget_config():
    """Get budget configuration"""
    return load_budget_config()


@budget_router.post("/config")
async def update_budget_config(config: BudgetConfig):
    """Update budget configuration"""
    save_budget_config(config.model_dump())
    return {"ok": True, "config": config.model_dump()}


@budget_router.get("/status")
async def get_budget_status():
    """Get current budget status with alerts"""
    config = load_budget_config()
    usage = load_usage()
    
    daily = calculate_usage_for_period(usage, 24)
    weekly = calculate_usage_for_period(usage, 168)  # 7 days
    monthly = calculate_usage_for_period(usage, 720)  # 30 days
    
    alerts = []
    
    # Check daily limit
    if daily['total_cost'] >= config.get('daily_limit', 10) * config.get('alert_threshold', 0.8):
        alerts.append({
            'type': 'warning' if daily['total_cost'] < config.get('daily_limit', 10) else 'critical',
            'period': 'daily',
            'message': f"Daily spend ${daily['total_cost']:.2f} / ${config.get('daily_limit', 10):.2f}",
            'percentage': min(100, round(daily['total_cost'] / config.get('daily_limit', 10) * 100, 1))
        })
    
    # Check weekly limit
    if weekly['total_cost'] >= config.get('weekly_limit', 50) * config.get('alert_threshold', 0.8):
        alerts.append({
            'type': 'warning' if weekly['total_cost'] < config.get('weekly_limit', 50) else 'critical',
            'period': 'weekly',
            'message': f"Weekly spend ${weekly['total_cost']:.2f} / ${config.get('weekly_limit', 50):.2f}",
            'percentage': min(100, round(weekly['total_cost'] / config.get('weekly_limit', 50) * 100, 1))
        })
    
    # Check monthly limit
    if monthly['total_cost'] >= config.get('monthly_limit', 200) * config.get('alert_threshold', 0.8):
        alerts.append({
            'type': 'warning' if monthly['total_cost'] < config.get('monthly_limit', 200) else 'critical',
            'period': 'monthly',
            'message': f"Monthly spend ${monthly['total_cost']:.2f} / ${config.get('monthly_limit', 200):.2f}",
            'percentage': min(100, round(monthly['total_cost'] / config.get('monthly_limit', 200) * 100, 1))
        })
    
    return {
        'config': config,
        'usage': {
            'daily': daily,
            'weekly': weekly,
            'monthly': monthly
        },
        'alerts': alerts,
        'timestamp': datetime.now(timezone.utc).isoformat()
    }


@budget_router.post("/log")
async def log_usage(entry: UsageEntry):
    """Log a usage entry"""
    usage = load_usage()
    usage.append(entry.model_dump())
    
    # Keep only last 30 days of data
    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    usage = [e for e in usage if datetime.fromisoformat(e['timestamp'].replace('Z', '+00:00')) >= cutoff]
    
    save_usage(usage)
    return {"ok": True}


@budget_router.get("/history")
async def get_usage_history(days: int = 7):
    """Get usage history for specified days"""
    usage = load_usage()
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    
    history = [e for e in usage if datetime.fromisoformat(e['timestamp'].replace('Z', '+00:00')) >= cutoff]
    
    # Group by day
    daily_totals = {}
    for entry in history:
        day = entry['timestamp'][:10]  # YYYY-MM-DD
        if day not in daily_totals:
            daily_totals[day] = {'cost': 0, 'calls': 0}
        daily_totals[day]['cost'] += entry.get('cost', 0)
        daily_totals[day]['calls'] += 1
    
    return {
        'history': history,
        'daily_totals': daily_totals
    }


@budget_router.get("/estimate")
async def estimate_task_cost(
    input_tokens: int = 1000,
    output_tokens: int = 500,
    model: str = "emergent-claude/claude-sonnet-4-5"
):
    """Estimate cost for a task"""
    # Model pricing (per 1M tokens)
    pricing = {
        'emergent-claude/claude-sonnet-4-5': {'input': 3.0, 'output': 15.0},
        'emergent-claude/claude-opus-4-5': {'input': 5.0, 'output': 25.0},
        'emergent-gpt/gpt-5.2': {'input': 1.75, 'output': 14.0},
        'openrouter/anthropic/claude-3.5-sonnet': {'input': 3.0, 'output': 15.0},
        'openrouter/deepseek/deepseek-chat': {'input': 0.14, 'output': 0.28},
        'openrouter/google/gemini-flash-1.5': {'input': 0, 'output': 0},
        'openrouter/openai/gpt-4o-mini': {'input': 0.15, 'output': 0.6}
    }
    
    model_pricing = pricing.get(model, {'input': 3.0, 'output': 15.0})
    
    input_cost = (input_tokens / 1_000_000) * model_pricing['input']
    output_cost = (output_tokens / 1_000_000) * model_pricing['output']
    total_cost = input_cost + output_cost
    
    return {
        'model': model,
        'input_tokens': input_tokens,
        'output_tokens': output_tokens,
        'input_cost': round(input_cost, 6),
        'output_cost': round(output_cost, 6),
        'total_cost': round(total_cost, 6),
        'pricing_per_1m': model_pricing
    }


# ============== Budget Approval Workflow ==============

APPROVALS_FILE = os.path.join(CONFIG_DIR, "budget_approvals.json")

APPROVAL_CHAIN = [
    {"step": 1, "role": "requester", "label": "Requester submits"},
    {"step": 2, "role": "dept_head", "label": "Department Head validates ROI"},
    {"step": 3, "role": "pmo", "label": "PMO reviews priorities"},
    {"step": 4, "role": "executive", "label": "Executive Team evaluates"},
    {"step": 5, "role": "wednesday", "label": "Wednesday prepares proposal"},
    {"step": 6, "role": "matt", "label": "Matt approves/rejects"}
]


class BudgetRequest(BaseModel):
    title: str
    description: str
    amount: float
    requester_agent: str
    department: str
    justification: str = ""
    roi_estimate: Optional[str] = None


def _load_approvals():
    if not os.path.exists(APPROVALS_FILE):
        return []
    try:
        with open(APPROVALS_FILE, 'r') as f:
            return json.load(f)
    except:
        return []


def _save_approvals(approvals):
    os.makedirs(CONFIG_DIR, exist_ok=True)
    with open(APPROVALS_FILE, 'w') as f:
        json.dump(approvals, f, indent=2)


@budget_router.get("/approvals")
async def get_budget_approvals(status: Optional[str] = None):
    """Get budget approval requests"""
    approvals = _load_approvals()
    if status:
        approvals = [a for a in approvals if a.get("status") == status]
    approvals.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"approvals": approvals, "total": len(approvals)}


@budget_router.post("/approvals")
async def create_budget_approval(request: BudgetRequest):
    """Submit a budget request into the approval chain"""
    approvals = _load_approvals()
    entry = {
        "id": f"budget_{int(datetime.now().timestamp() * 1000)}",
        "title": request.title,
        "description": request.description,
        "amount": request.amount,
        "requester_agent": request.requester_agent,
        "department": request.department,
        "justification": request.justification,
        "roi_estimate": request.roi_estimate,
        "status": "pending",
        "current_step": 1,
        "approval_chain": APPROVAL_CHAIN,
        "approvals": [{"step": 1, "role": "requester", "status": "submitted",
                        "by": request.requester_agent,
                        "at": datetime.now(timezone.utc).isoformat()}],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    approvals.append(entry)
    _save_approvals(approvals)
    return {"ok": True, "approval": entry}


@budget_router.put("/approvals/{approval_id}")
async def advance_approval(approval_id: str, action: str = "approve", comment: Optional[str] = None, by: str = "system"):
    """Advance or reject a budget approval"""
    approvals = _load_approvals()
    for i, appr in enumerate(approvals):
        if appr.get("id") == approval_id:
            if action == "reject":
                appr["status"] = "rejected"
                appr["approvals"].append({
                    "step": appr["current_step"],
                    "status": "rejected",
                    "by": by,
                    "comment": comment,
                    "at": datetime.now(timezone.utc).isoformat()
                })
            elif action == "approve":
                current = appr["current_step"]
                appr["approvals"].append({
                    "step": current,
                    "status": "approved",
                    "by": by,
                    "comment": comment,
                    "at": datetime.now(timezone.utc).isoformat()
                })
                if current >= len(APPROVAL_CHAIN):
                    appr["status"] = "approved"
                else:
                    appr["current_step"] = current + 1
            appr["updated_at"] = datetime.now(timezone.utc).isoformat()
            approvals[i] = appr
            _save_approvals(approvals)
            return {"ok": True, "approval": appr}
    raise HTTPException(status_code=404, detail="Approval not found")


@budget_router.get("/approvals/chain")
async def get_approval_chain():
    """Get the approval chain definition"""
    return {"chain": APPROVAL_CHAIN}
