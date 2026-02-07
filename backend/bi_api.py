"""Business Intelligence Hub API - Analytics and insights"""

import os
import json
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from collections import defaultdict
from fastapi import APIRouter
from pydantic import BaseModel

logger = logging.getLogger(__name__)

# Configuration paths
CLAWDBOT_CONFIG = os.path.expanduser("~/.clawdbot/clawdbot.json")
CLAWDBOT_LOGS = "/tmp/clawdbot"
TASKS_FILE = os.path.expanduser("~/.clawdbot/tasks.json")
DOCS_INDEX = os.path.expanduser("~/.clawdbot/documents/index.json")
HUB_FILE = os.path.expanduser("~/.clawdbot/agent_hub.json")
CRON_FILE = os.path.expanduser("~/.clawdbot/scheduled_tasks.json")

bi_router = APIRouter(prefix="/api/mission/bi")


def safe_load_json(path: str, default=None):
    """Safely load JSON file"""
    if default is None:
        default = {}
    if not os.path.exists(path):
        return default
    try:
        with open(path, 'r') as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Failed to load {path}: {e}")
        return default


@bi_router.get("/overview")
async def get_overview():
    """Get high-level overview of all systems"""
    # Load all data sources
    tasks = safe_load_json(TASKS_FILE, [])
    docs = safe_load_json(DOCS_INDEX, [])
    hub = safe_load_json(HUB_FILE, {"conversations": [], "handoffs": []})
    cron = safe_load_json(CRON_FILE, [])
    
    # Calculate metrics
    tasks_by_status = defaultdict(int)
    for task in tasks:
        tasks_by_status[task.get("status", "unknown")] += 1
    
    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "summary": {
            "total_tasks": len(tasks),
            "tasks_completed": tasks_by_status.get("done", 0),
            "tasks_in_progress": tasks_by_status.get("in_progress", 0),
            "tasks_queued": tasks_by_status.get("queued", 0),
            "total_documents": len(docs),
            "total_words": sum(d.get("word_count", 0) for d in docs),
            "agent_conversations": len(hub.get("conversations", [])),
            "scheduled_tasks": len(cron),
            "enabled_schedules": len([c for c in cron if c.get("enabled", True)])
        }
    }


@bi_router.get("/productivity")
async def get_productivity_metrics(days: int = 30):
    """Get productivity metrics over time"""
    tasks = safe_load_json(TASKS_FILE, [])
    
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    
    # Tasks completed per day
    completed_by_day = defaultdict(int)
    created_by_day = defaultdict(int)
    
    for task in tasks:
        # Check created date
        created = task.get("createdAt", task.get("created_at", ""))
        if created:
            try:
                created_date = datetime.fromisoformat(created.replace("Z", "+00:00"))
                if created_date >= cutoff:
                    day_key = created_date.strftime("%Y-%m-%d")
                    created_by_day[day_key] += 1
            except Exception:
                pass
        
        # Check completion date (for done tasks)
        if task.get("status") == "done":
            completed = task.get("completedAt", task.get("completed_at", created))
            if completed:
                try:
                    completed_date = datetime.fromisoformat(completed.replace("Z", "+00:00"))
                    if completed_date >= cutoff:
                        day_key = completed_date.strftime("%Y-%m-%d")
                        completed_by_day[day_key] += 1
                except Exception:
                    pass
    
    # Generate timeline
    timeline = []
    current = cutoff
    while current <= datetime.now(timezone.utc):
        day_key = current.strftime("%Y-%m-%d")
        timeline.append({
            "date": day_key,
            "created": created_by_day.get(day_key, 0),
            "completed": completed_by_day.get(day_key, 0)
        })
        current += timedelta(days=1)
    
    return {
        "period_days": days,
        "timeline": timeline,
        "totals": {
            "created": sum(created_by_day.values()),
            "completed": sum(completed_by_day.values())
        }
    }


@bi_router.get("/agents")
async def get_agent_analytics():
    """Get agent usage analytics"""
    hub = safe_load_json(HUB_FILE, {"conversations": [], "handoffs": []})
    tasks = safe_load_json(TASKS_FILE, [])
    
    # Count handoffs by agent
    handoffs_from = defaultdict(int)
    handoffs_to = defaultdict(int)
    
    for handoff in hub.get("handoffs", []):
        handoffs_from[handoff.get("from_agent", "unknown")] += 1
        handoffs_to[handoff.get("to_agent", "unknown")] += 1
    
    # Message counts
    messages_by_agent = defaultdict(int)
    for convo in hub.get("conversations", []):
        for msg in convo.get("messages", []):
            messages_by_agent[msg.get("from", "unknown")] += 1
    
    return {
        "handoffs": {
            "delegated": dict(handoffs_from),
            "received": dict(handoffs_to)
        },
        "messages": dict(messages_by_agent),
        "total_conversations": len(hub.get("conversations", [])),
        "total_handoffs": len(hub.get("handoffs", []))
    }


@bi_router.get("/knowledge-base")
async def get_knowledge_base_analytics():
    """Get knowledge base (documents) analytics"""
    docs = safe_load_json(DOCS_INDEX, [])
    
    # By category
    by_category = defaultdict(lambda: {"count": 0, "size": 0, "words": 0})
    
    # By file type
    by_type = defaultdict(lambda: {"count": 0, "size": 0})
    
    # Timeline
    uploads_by_month = defaultdict(int)
    
    total_size = 0
    total_words = 0
    
    for doc in docs:
        category = doc.get("category", "general")
        by_category[category]["count"] += 1
        by_category[category]["size"] += doc.get("size", 0)
        by_category[category]["words"] += doc.get("word_count", 0)
        
        ext = "." + doc.get("filename", "").split(".")[-1].lower()
        by_type[ext]["count"] += 1
        by_type[ext]["size"] += doc.get("size", 0)
        
        upload_date = doc.get("upload_date", "")
        if upload_date:
            try:
                month = upload_date[:7]  # YYYY-MM
                uploads_by_month[month] += 1
            except Exception:
                pass
        
        total_size += doc.get("size", 0)
        total_words += doc.get("word_count", 0)
    
    return {
        "total_documents": len(docs),
        "total_size_mb": round(total_size / 1024 / 1024, 2),
        "total_words": total_words,
        "by_category": dict(by_category),
        "by_type": dict(by_type),
        "uploads_by_month": dict(sorted(uploads_by_month.items()))
    }


@bi_router.get("/costs")
async def get_cost_analytics(days: int = 30):
    """Get cost analytics and projections"""
    # Model pricing (per 1M tokens)
    model_pricing = {
        "claude-sonnet": {"input": 3.0, "output": 15.0},
        "deepseek": {"input": 0.14, "output": 0.28},
        "gemini-flash": {"input": 0.075, "output": 0.30}
    }
    
    # Load tasks to estimate usage
    tasks = safe_load_json(TASKS_FILE, [])
    
    # Estimate costs per task based on complexity
    estimated_costs = defaultdict(float)
    
    for task in tasks:
        priority = task.get("priority", "medium")
        status = task.get("status", "queued")
        
        # Base token estimate
        base_tokens = 1000
        if priority == "high":
            base_tokens *= 1.5
        elif priority == "low":
            base_tokens *= 0.7
        
        # Only count completed tasks for actual costs
        if status == "done":
            # Estimate cost using default model
            cost = (base_tokens / 1000000) * (3.0 + 15.0)  # Claude pricing
            estimated_costs["completed"] += cost
        else:
            cost = (base_tokens / 1000000) * (3.0 + 15.0)
            estimated_costs["projected"] += cost
    
    # Daily average (projected)
    tasks_per_day = len([t for t in tasks if t.get("status") == "done"]) / max(days, 1)
    daily_cost = estimated_costs["completed"] / max(days, 1)
    monthly_projection = daily_cost * 30
    
    return {
        "period_days": days,
        "estimated_costs": {
            "completed_tasks": round(estimated_costs["completed"], 4),
            "projected_remaining": round(estimated_costs["projected"], 4)
        },
        "averages": {
            "daily_cost": round(daily_cost, 4),
            "daily_tasks": round(tasks_per_day, 2)
        },
        "projections": {
            "monthly": round(monthly_projection, 2),
            "quarterly": round(monthly_projection * 3, 2)
        },
        "model_pricing": model_pricing
    }


@bi_router.get("/health")
async def get_system_health():
    """Get system health metrics"""
    import subprocess
    
    health = {
        "gateway": {"status": "unknown", "uptime": None},
        "storage": {"used_mb": 0, "documents": 0},
        "scheduled_tasks": {"total": 0, "enabled": 0, "next_runs": []},
        "issues": []
    }
    
    # Check gateway status
    try:
        result = subprocess.run(
            ["supervisorctl", "status", "clawdbot-gateway"],
            capture_output=True, text=True, timeout=5
        )
        if "RUNNING" in result.stdout:
            health["gateway"]["status"] = "running"
            # Extract uptime
            parts = result.stdout.split()
            for i, part in enumerate(parts):
                if "uptime" in part.lower():
                    health["gateway"]["uptime"] = " ".join(parts[i+1:])
                    break
        else:
            health["gateway"]["status"] = "stopped"
            health["issues"].append("Gateway is not running")
    except Exception as e:
        health["gateway"]["status"] = "error"
        health["issues"].append(f"Gateway check failed: {e}")
    
    # Storage metrics
    docs = safe_load_json(DOCS_INDEX, [])
    total_size = sum(d.get("size", 0) for d in docs)
    health["storage"]["used_mb"] = round(total_size / 1024 / 1024, 2)
    health["storage"]["documents"] = len(docs)
    
    # Scheduled tasks
    cron = safe_load_json(CRON_FILE, [])
    health["scheduled_tasks"]["total"] = len(cron)
    health["scheduled_tasks"]["enabled"] = len([c for c in cron if c.get("enabled", True)])
    
    # Overall status
    health["overall"] = "healthy" if not health["issues"] else "warning"
    
    return health


@bi_router.get("/trends")
async def get_trends():
    """Get trend analysis"""
    tasks = safe_load_json(TASKS_FILE, [])
    docs = safe_load_json(DOCS_INDEX, [])
    hub = safe_load_json(HUB_FILE, {"conversations": [], "handoffs": []})
    
    # This week vs last week comparison
    now = datetime.now(timezone.utc)
    this_week_start = now - timedelta(days=7)
    last_week_start = now - timedelta(days=14)
    
    this_week_tasks = 0
    last_week_tasks = 0
    
    for task in tasks:
        created = task.get("createdAt", task.get("created_at", ""))
        if created:
            try:
                created_date = datetime.fromisoformat(created.replace("Z", "+00:00"))
                if created_date >= this_week_start:
                    this_week_tasks += 1
                elif created_date >= last_week_start:
                    last_week_tasks += 1
            except Exception:
                pass
    
    # Calculate change percentage
    task_change = 0
    if last_week_tasks > 0:
        task_change = round(((this_week_tasks - last_week_tasks) / last_week_tasks) * 100, 1)
    
    return {
        "tasks": {
            "this_week": this_week_tasks,
            "last_week": last_week_tasks,
            "change_percent": task_change,
            "trend": "up" if task_change > 0 else "down" if task_change < 0 else "stable"
        },
        "documents": {
            "total": len(docs),
            "recent": len([d for d in docs if d.get("upload_date", "")[:10] >= this_week_start.strftime("%Y-%m-%d")])
        },
        "agent_activity": {
            "conversations": len(hub.get("conversations", [])),
            "handoffs": len(hub.get("handoffs", []))
        }
    }
