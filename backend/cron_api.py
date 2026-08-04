"""Cron Scheduler API - Scheduled task management"""

import os
import json
import logging
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from croniter import croniter

logger = logging.getLogger(__name__)

# Configuration
CRON_FILE = os.path.expanduser("~/.clawdbot/scheduled_tasks.json")

cron_router = APIRouter(prefix="/api/mission/cron")


class ScheduledTask(BaseModel):
    name: str
    description: Optional[str] = None
    cron_expression: str  # e.g., "0 9 * * *" for daily at 9am
    agent: str = "main"
    task_type: str = "message"  # message, command, workflow
    payload: str  # The task content (message, command, etc.)
    enabled: bool = True
    tags: List[str] = []


class TaskUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    cron_expression: Optional[str] = None
    agent: Optional[str] = None
    payload: Optional[str] = None
    enabled: Optional[bool] = None
    tags: Optional[List[str]] = None


def load_tasks() -> List[dict]:
    """Load scheduled tasks"""
    if not os.path.exists(CRON_FILE):
        return []
    try:
        with open(CRON_FILE, 'r') as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Failed to load tasks: {e}")
        return []


def save_tasks(tasks: List[dict]):
    """Save scheduled tasks"""
    os.makedirs(os.path.dirname(CRON_FILE), exist_ok=True)
    with open(CRON_FILE, 'w') as f:
        json.dump(tasks, f, indent=2)


def validate_cron(expression: str) -> bool:
    """Validate cron expression"""
    try:
        croniter(expression)
        return True
    except Exception:
        return False


def get_next_run(expression: str) -> str:
    """Get next run time for cron expression"""
    try:
        cron = croniter(expression, datetime.now())
        next_run = cron.get_next(datetime)
        return next_run.isoformat()
    except Exception:
        return ""


def get_human_readable_schedule(expression: str) -> str:
    """Convert cron expression to human readable format"""
    parts = expression.split()
    if len(parts) != 5:
        return expression
    
    minute, hour, day, month, weekday = parts
    
    # Common patterns
    if expression == "* * * * *":
        return "Every minute"
    if expression == "0 * * * *":
        return "Every hour"
    if expression == "0 0 * * *":
        return "Daily at midnight"
    if minute != "*" and hour != "*" and day == "*" and month == "*" and weekday == "*":
        return f"Daily at {hour}:{minute.zfill(2)}"
    if weekday != "*" and day == "*":
        days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        try:
            day_name = days[int(weekday)]
            return f"Every {day_name} at {hour}:{minute.zfill(2)}"
        except (ValueError, IndexError):
            pass
    
    return expression


@cron_router.get("")
async def list_scheduled_tasks(
    enabled_only: bool = False,
    agent: Optional[str] = None,
    tag: Optional[str] = None
):
    """List all scheduled tasks"""
    tasks = load_tasks()
    
    if enabled_only:
        tasks = [t for t in tasks if t.get("enabled", True)]
    
    if agent:
        tasks = [t for t in tasks if t.get("agent") == agent]
    
    if tag:
        tasks = [t for t in tasks if tag in t.get("tags", [])]
    
    # Add next run time and human readable schedule
    for task in tasks:
        task["next_run"] = get_next_run(task.get("cron_expression", ""))
        task["schedule_readable"] = get_human_readable_schedule(task.get("cron_expression", ""))
    
    # Sort by next run
    tasks.sort(key=lambda x: x.get("next_run", "9999"))
    
    return {
        "tasks": tasks,
        "total": len(tasks),
        "enabled_count": len([t for t in tasks if t.get("enabled", True)])
    }


@cron_router.post("")
async def create_scheduled_task(task: ScheduledTask):
    """Create a new scheduled task"""
    if not validate_cron(task.cron_expression):
        raise HTTPException(status_code=400, detail="Invalid cron expression")
    
    tasks = load_tasks()
    
    # Check for duplicate names
    if any(t.get("name") == task.name for t in tasks):
        raise HTTPException(status_code=400, detail="Task with this name already exists")
    
    task_entry = {
        "id": f"cron_{int(datetime.now().timestamp() * 1000)}",
        "name": task.name,
        "description": task.description,
        "cron_expression": task.cron_expression,
        "agent": task.agent,
        "task_type": task.task_type,
        "payload": task.payload,
        "enabled": task.enabled,
        "tags": task.tags,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "last_run": None,
        "last_result": None,
        "run_count": 0
    }
    
    tasks.append(task_entry)
    save_tasks(tasks)
    
    # Add computed fields
    task_entry["next_run"] = get_next_run(task.cron_expression)
    task_entry["schedule_readable"] = get_human_readable_schedule(task.cron_expression)
    
    return {"ok": True, "task": task_entry}


@cron_router.get("/{task_id}")
async def get_scheduled_task(task_id: str):
    """Get task details"""
    tasks = load_tasks()
    
    for task in tasks:
        if task.get("id") == task_id:
            task["next_run"] = get_next_run(task.get("cron_expression", ""))
            task["schedule_readable"] = get_human_readable_schedule(task.get("cron_expression", ""))
            return task
    
    raise HTTPException(status_code=404, detail="Task not found")


@cron_router.put("/{task_id}")
async def update_scheduled_task(task_id: str, update: TaskUpdate):
    """Update a scheduled task"""
    tasks = load_tasks()
    
    for i, task in enumerate(tasks):
        if task.get("id") == task_id:
            if update.name is not None:
                task["name"] = update.name
            if update.description is not None:
                task["description"] = update.description
            if update.cron_expression is not None:
                if not validate_cron(update.cron_expression):
                    raise HTTPException(status_code=400, detail="Invalid cron expression")
                task["cron_expression"] = update.cron_expression
            if update.agent is not None:
                task["agent"] = update.agent
            if update.payload is not None:
                task["payload"] = update.payload
            if update.enabled is not None:
                task["enabled"] = update.enabled
            if update.tags is not None:
                task["tags"] = update.tags
            
            task["updated_at"] = datetime.now(timezone.utc).isoformat()
            tasks[i] = task
            save_tasks(tasks)
            
            task["next_run"] = get_next_run(task.get("cron_expression", ""))
            task["schedule_readable"] = get_human_readable_schedule(task.get("cron_expression", ""))
            
            return {"ok": True, "task": task}
    
    raise HTTPException(status_code=404, detail="Task not found")


@cron_router.delete("/{task_id}")
async def delete_scheduled_task(task_id: str):
    """Delete a scheduled task"""
    tasks = load_tasks()
    
    for i, task in enumerate(tasks):
        if task.get("id") == task_id:
            tasks.pop(i)
            save_tasks(tasks)
            return {"ok": True, "message": "Task deleted"}
    
    raise HTTPException(status_code=404, detail="Task not found")


@cron_router.post("/{task_id}/toggle")
async def toggle_scheduled_task(task_id: str):
    """Toggle task enabled/disabled"""
    tasks = load_tasks()
    
    for task in tasks:
        if task.get("id") == task_id:
            task["enabled"] = not task.get("enabled", True)
            save_tasks(tasks)
            return {
                "ok": True,
                "enabled": task["enabled"],
                "message": f"Task {'enabled' if task['enabled'] else 'disabled'}"
            }
    
    raise HTTPException(status_code=404, detail="Task not found")


@cron_router.post("/{task_id}/run")
async def run_task_now(task_id: str):
    """Run a scheduled task immediately"""
    tasks = load_tasks()
    
    task = None
    for t in tasks:
        if t.get("id") == task_id:
            task = t
            break
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Record that we're running it
    task["last_run"] = datetime.now(timezone.utc).isoformat()
    task["run_count"] = task.get("run_count", 0) + 1
    
    # For now, just return success - actual execution would be handled by a background worker
    task["last_result"] = "triggered"
    save_tasks(tasks)
    
    return {
        "ok": True,
        "message": f"Task '{task['name']}' triggered",
        "task_id": task_id,
        "agent": task.get("agent"),
        "payload": task.get("payload")
    }


@cron_router.get("/presets/list")
async def get_cron_presets():
    """Get common cron expression presets"""
    return {
        "presets": [
            {"expression": "* * * * *", "name": "Every minute", "category": "frequent"},
            {"expression": "*/5 * * * *", "name": "Every 5 minutes", "category": "frequent"},
            {"expression": "*/15 * * * *", "name": "Every 15 minutes", "category": "frequent"},
            {"expression": "*/30 * * * *", "name": "Every 30 minutes", "category": "frequent"},
            {"expression": "0 * * * *", "name": "Every hour", "category": "hourly"},
            {"expression": "0 */2 * * *", "name": "Every 2 hours", "category": "hourly"},
            {"expression": "0 */6 * * *", "name": "Every 6 hours", "category": "hourly"},
            {"expression": "0 9 * * *", "name": "Daily at 9:00 AM", "category": "daily"},
            {"expression": "0 0 * * *", "name": "Daily at midnight", "category": "daily"},
            {"expression": "0 12 * * *", "name": "Daily at noon", "category": "daily"},
            {"expression": "0 18 * * *", "name": "Daily at 6:00 PM", "category": "daily"},
            {"expression": "0 9 * * 1", "name": "Every Monday at 9:00 AM", "category": "weekly"},
            {"expression": "0 9 * * 1-5", "name": "Weekdays at 9:00 AM", "category": "weekly"},
            {"expression": "0 10 * * 0", "name": "Every Sunday at 10:00 AM", "category": "weekly"},
            {"expression": "0 0 1 * *", "name": "First day of month", "category": "monthly"},
            {"expression": "0 0 15 * *", "name": "15th of month", "category": "monthly"}
        ]
    }


@cron_router.post("/validate")
async def validate_cron_expression(expression: str):
    """Validate a cron expression and show next runs"""
    if not validate_cron(expression):
        return {
            "valid": False,
            "error": "Invalid cron expression"
        }
    
    # Get next 5 runs
    try:
        cron = croniter(expression, datetime.now())
        next_runs = []
        for _ in range(5):
            next_run = cron.get_next(datetime)
            next_runs.append(next_run.isoformat())
        
        return {
            "valid": True,
            "readable": get_human_readable_schedule(expression),
            "next_runs": next_runs
        }
    except Exception as e:
        return {
            "valid": False,
            "error": str(e)
        }



# ============== Communication Protocols ==============

MEETINGS_FILE = os.path.expanduser("~/.clawdbot/meetings.json")

WEEKLY_AI_PROTOCOLS = [
    {
        "id": "daily_standup",
        "name": "Daily Standup",
        "cron": "0 9 * * 1-5",
        "time_label": "9:00 AM EST, Weekdays",
        "participants": ["wednesday", "saturday", "sunday", "pmo", "monday", "tuesday", "thursday", "friday", "people"],
        "format": "What's working? What's broken? What's next?",
        "duration": "15-30 min",
        "owner": "wednesday"
    },
    {
        "id": "weekly_strategy",
        "name": "Weekly Strategy",
        "cron": "0 8 * * 1",
        "time_label": "Mondays 8:00 AM EST",
        "participants": ["wednesday", "saturday", "sunday"],
        "format": "Review week, set priorities, evaluate opportunities",
        "duration": "1-2 hours",
        "owner": "saturday"
    },
    {
        "id": "weekly_security",
        "name": "Weekly Security Review",
        "cron": "0 14 * * 5",
        "time_label": "Fridays 2:00 PM EST",
        "participants": ["sentinel", "wednesday"],
        "format": "Security audit, compliance check, incident review",
        "duration": "30 min",
        "owner": "sentinel"
    }
]


def _load_meetings():
    if not os.path.exists(MEETINGS_FILE):
        return {"protocols": WEEKLY_AI_PROTOCOLS, "logs": []}
    try:
        with open(MEETINGS_FILE, 'r') as f:
            return json.load(f)
    except:
        return {"protocols": WEEKLY_AI_PROTOCOLS, "logs": []}


def _save_meetings(data):
    os.makedirs(os.path.dirname(MEETINGS_FILE), exist_ok=True)
    with open(MEETINGS_FILE, 'w') as f:
        json.dump(data, f, indent=2)


@cron_router.get("/protocols/meetings")
async def get_meeting_protocols():
    """Get communication protocols / recurring meetings"""
    data = _load_meetings()
    protocols = data.get("protocols", WEEKLY_AI_PROTOCOLS)
    for p in protocols:
        p["next_run"] = get_next_run(p.get("cron", ""))
        p["schedule_readable"] = get_human_readable_schedule(p.get("cron", ""))
    return {"protocols": protocols}


@cron_router.post("/protocols/meetings/{protocol_id}/log")
async def log_meeting(protocol_id: str, summary: str = "", attendees: str = "", action_items: str = ""):
    """Log a completed meeting"""
    data = _load_meetings()
    log_entry = {
        "protocol_id": protocol_id,
        "summary": summary,
        "attendees": attendees,
        "action_items": action_items,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    if "logs" not in data:
        data["logs"] = []
    data["logs"].append(log_entry)
    _save_meetings(data)
    return {"ok": True, "log": log_entry}


@cron_router.get("/protocols/meetings/logs")
async def get_meeting_logs(limit: int = 20):
    """Get meeting logs"""
    data = _load_meetings()
    logs = data.get("logs", [])
    logs.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    return {"logs": logs[:limit], "total": len(logs)}
