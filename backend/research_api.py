"""Use Case Research System - Market scanning, competitive intel, opportunity tracking"""

import os
import json
import logging
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger(__name__)

RESEARCH_FILE = os.path.expanduser("~/.clawdbot/research.json")

research_router = APIRouter(prefix="/api/mission/research")


class ResearchItem(BaseModel):
    title: str
    category: str = "opportunity"  # opportunity, competitive, market, technology, trend
    description: str = ""
    source: Optional[str] = None
    assigned_agent: str = "saturday"  # CSO owns research by default
    status: str = "new"  # new, investigating, validated, invalidated, archived
    priority: str = "medium"
    tags: List[str] = []
    findings: Optional[str] = None
    action_items: List[str] = []
    market_size: Optional[str] = None
    confidence: Optional[int] = None  # 0-100


class ResearchUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    source: Optional[str] = None
    assigned_agent: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    tags: Optional[List[str]] = None
    findings: Optional[str] = None
    action_items: Optional[List[str]] = None
    market_size: Optional[str] = None
    confidence: Optional[int] = None


def _load_research():
    if not os.path.exists(RESEARCH_FILE):
        return []
    try:
        with open(RESEARCH_FILE, 'r') as f:
            return json.load(f)
    except:
        return []


def _save_research(items):
    os.makedirs(os.path.dirname(RESEARCH_FILE), exist_ok=True)
    with open(RESEARCH_FILE, 'w') as f:
        json.dump(items, f, indent=2)


@research_router.get("/items")
async def get_research_items(
    category: Optional[str] = None,
    status: Optional[str] = None,
    agent: Optional[str] = None
):
    """Get research items with optional filters"""
    items = _load_research()
    if category:
        items = [i for i in items if i.get("category") == category]
    if status:
        items = [i for i in items if i.get("status") == status]
    if agent:
        items = [i for i in items if i.get("assigned_agent") == agent]
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"items": items, "total": len(items)}


@research_router.post("/items")
async def create_research_item(item: ResearchItem):
    """Create a new research item"""
    items = _load_research()
    entry = {
        "id": f"res_{int(datetime.now().timestamp() * 1000)}",
        **item.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    items.append(entry)
    _save_research(items)
    return {"ok": True, "item": entry}


@research_router.put("/items/{item_id}")
async def update_research_item(item_id: str, update: ResearchUpdate):
    """Update a research item"""
    items = _load_research()
    for i, item in enumerate(items):
        if item.get("id") == item_id:
            for field, value in update.model_dump(exclude_none=True).items():
                item[field] = value
            item["updated_at"] = datetime.now(timezone.utc).isoformat()
            items[i] = item
            _save_research(items)
            return {"ok": True, "item": item}
    raise HTTPException(status_code=404, detail="Research item not found")


@research_router.delete("/items/{item_id}")
async def delete_research_item(item_id: str):
    """Delete a research item"""
    items = _load_research()
    original = len(items)
    items = [i for i in items if i.get("id") != item_id]
    if len(items) == original:
        raise HTTPException(status_code=404, detail="Not found")
    _save_research(items)
    return {"ok": True}


@research_router.get("/stats")
async def get_research_stats():
    """Get research pipeline stats"""
    items = _load_research()
    by_category = {}
    by_status = {}
    by_agent = {}
    for item in items:
        cat = item.get("category", "other")
        by_category[cat] = by_category.get(cat, 0) + 1
        st = item.get("status", "new")
        by_status[st] = by_status.get(st, 0) + 1
        agent = item.get("assigned_agent", "unassigned")
        by_agent[agent] = by_agent.get(agent, 0) + 1

    validated = [i for i in items if i.get("status") == "validated"]
    avg_confidence = (
        sum(i.get("confidence", 0) for i in validated) / len(validated)
        if validated else 0
    )

    return {
        "total": len(items),
        "by_category": by_category,
        "by_status": by_status,
        "by_agent": by_agent,
        "validated_count": len(validated),
        "avg_confidence": round(avg_confidence, 1)
    }
