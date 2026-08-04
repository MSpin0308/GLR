"""Router Ledger API - Routing decision logging and budget tracking"""

import os
import json
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router_api = APIRouter(prefix="/api/mission/router")

LEDGER_FILE = os.path.expanduser("~/.clawdbot/routing_ledger.json")
BUDGET_FILE = os.path.expanduser("~/.clawdbot/budget.json")


class RoutingDecision(BaseModel):
    route_to_agent: str
    model: str
    max_output_tokens: int = 800
    reason: str
    risk_level: str = "low"
    sensitivity: str = "none"
    requires_human_approval: bool = False
    subagents_allowed: bool = True
    notes_for_receiver: str = ""
    task_summary: str = ""


def _load_ledger():
    if not os.path.exists(LEDGER_FILE):
        return []
    try:
        with open(LEDGER_FILE, 'r') as f:
            return json.load(f)
    except:
        return []


def _save_ledger(entries):
    os.makedirs(os.path.dirname(LEDGER_FILE), exist_ok=True)
    # Keep last 500 entries
    with open(LEDGER_FILE, 'w') as f:
        json.dump(entries[-500:], f, indent=2)


@router_api.post("/log")
async def log_routing_decision(decision: RoutingDecision):
    """Log a routing decision to the ledger"""
    entries = _load_ledger()
    entry = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "route_to_agent": decision.route_to_agent,
        "model": decision.model,
        "max_output_tokens": decision.max_output_tokens,
        "reason": decision.reason,
        "risk_level": decision.risk_level,
        "sensitivity": decision.sensitivity,
        "requires_human_approval": decision.requires_human_approval,
        "subagents_allowed": decision.subagents_allowed,
        "task_summary": decision.task_summary
    }
    entries.append(entry)
    _save_ledger(entries)
    return {"ok": True, "entry": entry}


@router_api.get("/ledger")
async def get_routing_ledger(limit: int = 50):
    """Get recent routing decisions"""
    entries = _load_ledger()
    entries.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    
    # Stats
    by_model = {}
    by_risk = {}
    for e in entries:
        m = e.get("model", "unknown")
        by_model[m] = by_model.get(m, 0) + 1
        r = e.get("risk_level", "unknown")
        by_risk[r] = by_risk.get(r, 0) + 1
    
    return {
        "entries": entries[:limit],
        "total": len(entries),
        "by_model": by_model,
        "by_risk": by_risk
    }


@router_api.get("/budget-status")
async def get_router_budget_status():
    """Get current budget utilization with monthly policy enforcement"""
    # Load budget config
    budget = {"daily_limit": 8, "weekly_limit": 55, "monthly_hard_cap_usd": 250, "monthly_soft_cap_usd": 200}
    if os.path.exists(BUDGET_FILE):
        try:
            with open(BUDGET_FILE, 'r') as f:
                budget.update(json.load(f))
        except:
            pass
    
    entries = _load_ledger()
    now = datetime.now(timezone.utc)
    day_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = day_start - timedelta(days=day_start.weekday())
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Check if epoch needs reset (1st of month)
    epoch_start = budget.get("budget_epoch_start", "")
    if epoch_start:
        try:
            epoch_dt = datetime.fromisoformat(epoch_start.replace("Z", "+00:00"))
            if epoch_dt < month_start:
                # New month — auto-reset epoch
                budget["budget_epoch_start"] = month_start.isoformat()
                budget["budget_exceeded"] = False
                budget["throttle_active"] = False
                budget["lockdown_active"] = False
                # Calculate next reset
                if now.month == 12:
                    nr = datetime(now.year + 1, 1, 1, 5, 0, 0, tzinfo=timezone.utc)
                else:
                    nr = datetime(now.year, now.month + 1, 1, 5, 0, 0, tzinfo=timezone.utc)
                budget["next_reset_utc"] = nr.isoformat()
                with open(BUDGET_FILE, 'w') as f:
                    json.dump(budget, f, indent=2)
                # Only count entries from new epoch
                entries = [e for e in entries if e.get("timestamp", "") >= month_start.isoformat()]
        except:
            pass
    
    MODEL_COST_PER_1K = {
        "deepseek": 0.00014,
        "flash": 0.0,
        "sonnet": 0.015,
        "opus": 0.025
    }
    
    daily_spend = 0.0
    weekly_spend = 0.0
    monthly_spend = 0.0
    
    for e in entries:
        try:
            ts = datetime.fromisoformat(e["timestamp"].replace("Z", "+00:00"))
        except:
            continue
        model = e.get("model", "deepseek")
        tokens = e.get("max_output_tokens", 800)
        cost = MODEL_COST_PER_1K.get(model, 0.001) * (tokens / 1000)
        
        if ts >= month_start:
            monthly_spend += cost
        if ts >= week_start:
            weekly_spend += cost
        if ts >= day_start:
            daily_spend += cost
    
    hard_cap = budget.get("monthly_hard_cap_usd", 250)
    soft_cap = budget.get("monthly_soft_cap_usd", 200)
    monthly_pct = (monthly_spend / hard_cap * 100) if hard_cap > 0 else 0
    daily_pct = (daily_spend / budget.get("daily_limit", 8) * 100) if budget.get("daily_limit", 8) > 0 else 0
    weekly_pct = (weekly_spend / budget.get("weekly_limit", 55) * 100) if budget.get("weekly_limit", 55) > 0 else 0
    
    # Determine active policy state
    policy_state = "normal"
    if monthly_pct >= 100:
        policy_state = "hard_block"
    elif monthly_pct >= 95:
        policy_state = "approval_required"
    elif monthly_pct >= 85:
        policy_state = "cheapest_only"
    elif monthly_pct >= 70:
        policy_state = "warn"
    
    return {
        "daily_spend": round(daily_spend, 4),
        "daily_limit": budget.get("daily_limit", 8),
        "daily_percent": round(daily_pct, 1),
        "weekly_spend": round(weekly_spend, 4),
        "weekly_limit": budget.get("weekly_limit", 55),
        "weekly_percent": round(weekly_pct, 1),
        "monthly_spend": round(monthly_spend, 4),
        "monthly_hard_cap": hard_cap,
        "monthly_soft_cap": soft_cap,
        "monthly_percent": round(monthly_pct, 1),
        "policy_state": policy_state,
        "throttle_active": daily_pct > 70 or weekly_pct > 70 or monthly_pct >= 85,
        "lockdown_active": daily_pct > 90 or weekly_pct > 90 or monthly_pct >= 95,
        "hard_block": monthly_pct >= 100,
        "budget_source": "openrouter_balance",
        "reset_day": 1,
        "timezone": "America/Detroit",
        "epoch_start": budget.get("budget_epoch_start", "")
    }
