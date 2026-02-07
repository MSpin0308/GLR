"""Task management API endpoints"""

import os
import json
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

# Configuration paths
TASKS_FILE = os.path.expanduser("~/.clawdbot/tasks.json")

tasks_router = APIRouter(prefix="/api/mission/tasks")


class Task(BaseModel):
    id: str
    title: str
    description: Optional[str] = ""
    status: str = "queued"  # queued, in_progress, review, done
    priority: str = "medium"  # high, medium, low
    momentum: int = 70  # 0-100
    estimatedMinutes: Optional[int] = 30
    createdAt: Optional[str] = None
    completedAt: Optional[str] = None
    tags: List[str] = []
    dri: Optional[str] = None  # Directly Responsible Individual (agent id)
    done_criteria: Optional[str] = None  # Explicit measurable completion criteria
    next_action: Optional[str] = None  # Concrete immediate next step
    risks: Optional[str] = None  # Known risks


class CreateTaskRequest(BaseModel):
    title: str
    description: Optional[str] = ""
    priority: str = "medium"
    estimatedMinutes: Optional[int] = 30
    tags: List[str] = []
    dri: Optional[str] = None
    done_criteria: Optional[str] = None
    next_action: Optional[str] = None
    risks: Optional[str] = None


class UpdateTaskRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    momentum: Optional[int] = None
    estimatedMinutes: Optional[int] = None
    tags: Optional[List[str]] = None
    dri: Optional[str] = None
    done_criteria: Optional[str] = None
    next_action: Optional[str] = None
    risks: Optional[str] = None


def load_tasks() -> List[dict]:
    """Load tasks from file"""
    if not os.path.exists(TASKS_FILE):
        return []
    try:
        with open(TASKS_FILE, 'r') as f:
            return json.load(f)
    except:
        return []


def save_tasks(tasks: List[dict]):
    """Save tasks to file"""
    os.makedirs(os.path.dirname(TASKS_FILE), exist_ok=True)
    with open(TASKS_FILE, 'w') as f:
        json.dump(tasks, f, indent=2)


def calculate_momentum(task: dict) -> int:
    """Calculate momentum score for a task"""
    score = 70  # Base score
    
    # Priority boost
    if task.get('priority') == 'high':
        score += 15
    elif task.get('priority') == 'low':
        score -= 10
    
    # Status boost
    if task.get('status') == 'in_progress':
        score += 10
    elif task.get('status') == 'review':
        score += 5
    
    # Time factor - older queued tasks get boost
    created = task.get('createdAt')
    if created and task.get('status') == 'queued':
        try:
            created_dt = datetime.fromisoformat(created.replace('Z', '+00:00'))
            age_hours = (datetime.now(timezone.utc) - created_dt).total_seconds() / 3600
            if age_hours > 24:
                score += min(int(age_hours / 24) * 5, 20)  # Max 20 bonus
        except:
            pass
    
    return max(0, min(100, score))


@tasks_router.get("")
async def get_tasks(status: Optional[str] = None):
    """Get all tasks, optionally filtered by status"""
    tasks = load_tasks()
    
    # Recalculate momentum for all tasks
    for task in tasks:
        task['momentum'] = calculate_momentum(task)
    
    if status:
        tasks = [t for t in tasks if t.get('status') == status]
    
    # Sort by momentum (highest first)
    tasks.sort(key=lambda t: t.get('momentum', 0), reverse=True)
    
    return {"tasks": tasks}


@tasks_router.post("")
async def create_task(request: CreateTaskRequest):
    """Create a new task"""
    tasks = load_tasks()
    
    new_task = {
        "id": str(int(datetime.now().timestamp() * 1000)),
        "title": request.title,
        "description": request.description,
        "status": "queued",
        "priority": request.priority,
        "momentum": 70,
        "estimatedMinutes": request.estimatedMinutes,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "completedAt": None,
        "tags": request.tags,
        "dri": request.dri,
        "done_criteria": request.done_criteria,
        "next_action": request.next_action,
        "risks": request.risks
    }
    
    new_task['momentum'] = calculate_momentum(new_task)
    tasks.append(new_task)
    save_tasks(tasks)
    
    return {"ok": True, "task": new_task}


@tasks_router.put("/{task_id}")
async def update_task(task_id: str, request: UpdateTaskRequest):
    """Update a task"""
    tasks = load_tasks()
    
    task_idx = None
    for idx, task in enumerate(tasks):
        if task.get('id') == task_id:
            task_idx = idx
            break
    
    if task_idx is None:
        raise HTTPException(status_code=404, detail="Task not found")
    
    task = tasks[task_idx]
    
    # Update fields if provided
    if request.title is not None:
        task['title'] = request.title
    if request.description is not None:
        task['description'] = request.description
    if request.status is not None:
        old_status = task.get('status')
        task['status'] = request.status
        # Set completedAt when moving to done
        if request.status == 'done' and old_status != 'done':
            task['completedAt'] = datetime.now(timezone.utc).isoformat()
    if request.priority is not None:
        task['priority'] = request.priority
    if request.estimatedMinutes is not None:
        task['estimatedMinutes'] = request.estimatedMinutes
    if request.tags is not None:
        task['tags'] = request.tags
    if request.dri is not None:
        task['dri'] = request.dri
    if request.done_criteria is not None:
        task['done_criteria'] = request.done_criteria
    if request.next_action is not None:
        task['next_action'] = request.next_action
    if request.risks is not None:
        task['risks'] = request.risks
    
    # Recalculate momentum
    task['momentum'] = calculate_momentum(task)
    
    tasks[task_idx] = task
    save_tasks(tasks)
    
    return {"ok": True, "task": task}


@tasks_router.delete("/{task_id}")
async def delete_task(task_id: str):
    """Delete a task"""
    tasks = load_tasks()
    original_count = len(tasks)
    
    tasks = [t for t in tasks if t.get('id') != task_id]
    
    if len(tasks) == original_count:
        raise HTTPException(status_code=404, detail="Task not found")
    
    save_tasks(tasks)
    
    return {"ok": True, "message": "Task deleted"}


@tasks_router.get("/stats")
async def get_task_stats():
    """Get task statistics"""
    tasks = load_tasks()
    
    stats = {
        "total": len(tasks),
        "queued": len([t for t in tasks if t.get('status') == 'queued']),
        "in_progress": len([t for t in tasks if t.get('status') == 'in_progress']),
        "review": len([t for t in tasks if t.get('status') == 'review']),
        "done": len([t for t in tasks if t.get('status') == 'done']),
        "high_priority": len([t for t in tasks if t.get('priority') == 'high' and t.get('status') != 'done']),
        "avg_momentum": sum(t.get('momentum', 0) for t in tasks) / len(tasks) if tasks else 0
    }
    
    return stats
