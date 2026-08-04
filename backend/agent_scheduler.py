"""Agent Automation Scheduler — Cron jobs for automated agent tasks.

Runs periodic tasks:
1. Research Queue: Agents pick up unmapped methods and research state statutes
2. Deadline Monitor: Check enforcement deadlines across all cases, create alerts
3. OSINT Auto-search: For new cases, run basic OSINT to fill intelligence gaps
"""

import os
import json
import asyncio
import logging
from datetime import datetime, timezone
from fastapi import APIRouter

logger = logging.getLogger(__name__)

agent_scheduler = APIRouter(prefix="/api/glrs/scheduler")


async def _call_bridge_agent(message: str, agent: str = "research", timeout: int = 30):
    """Call an agent through the bridge API"""
    import httpx
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post("http://localhost:8001/api/bridge/chat", json={
                "message": message, "agent": agent, "session_id": f"scheduler_{agent}_{int(datetime.now().timestamp())}"
            })
            if resp.status_code == 200:
                data = resp.json()
                return data.get("response", "")
    except Exception as e:
        logger.warning(f"Agent call failed ({agent}): {e}")
    return None


@agent_scheduler.post("/run/research-next")
async def run_research_next_item():
    """Pick up the next unmapped high-priority item from the research queue and have an agent research it."""
    from case_status_flags import _load_research_queue, _save_research_queue

    queue = _load_research_queue()
    unmapped = [e for e in queue if e.get("status") == "unmapped" and e.get("priority") == "high"]

    if not unmapped:
        unmapped = [e for e in queue if e.get("status") == "unmapped"]

    if not unmapped:
        return {"ok": True, "message": "No unmapped items remaining", "processed": 0}

    item = unmapped[0]
    method_id = item["method_id"]
    state = item["state"]

    STATE_NAMES = {"WI": "Wisconsin", "MI": "Michigan", "IN": "Indiana", "IL": "Illinois", "MN": "Minnesota"}
    state_name = STATE_NAMES.get(state, state)

    STATE_LAW_URLS = {
        "WI": "Wisconsin State Law Library (wsll.wi.gov) and wicourts.gov/forms",
        "MI": "Michigan Courts SCAO forms (courts.michigan.gov)",
        "MN": "Minnesota Courts (mncourts.gov/getforms)",
        "IL": "Illinois Courts (illinoiscourts.gov/documents-and-forms)",
        "IN": "Indiana Courts (in.gov/courts/publications/forms)",
    }

    prompt = f"""Research the enforcement method "{method_id.replace('_', ' ')}" for {state_name}.

Find and provide:
1. STATUTORY AUTHORITY: The exact statute number(s) that authorize this enforcement method in {state_name}
2. COURT FORMS: Any required court form numbers and names
3. FILING LOCATION: Which court or office to file at
4. NOTICE REQUIREMENTS: Any required notice to debtor, timing
5. SERVICE REQUIREMENTS: How to serve (personal, mail, etc.)
6. DEADLINES: Any waiting periods, response deadlines, or expiration periods
7. COST ESTIMATE: Approximate filing fees

Search at: {STATE_LAW_URLS.get(state, 'state court website')}

Provide the information in a structured format. Be specific with statute numbers and form numbers."""

    # Mark as in_progress
    item["status"] = "in_progress"
    item["researched_by"] = "research_agent"
    item["research_started_at"] = datetime.now(timezone.utc).isoformat()
    _save_research_queue(queue)

    # Call agent
    result = await _call_bridge_agent(prompt, "research", timeout=45)

    if result:
        # Parse agent response and update queue entry as draft
        item["status"] = "draft"
        item["notes"] = result[:2000]
        item["research_confidence"] = 0.7
        item["submitted_at"] = datetime.now(timezone.utc).isoformat()

        # Try to extract statute refs from response
        import re
        statute_pattern = re.findall(r'(?:§|Section|Stat\.?)\s*[\d]+[\.\-\d]*', result)
        if statute_pattern:
            item["authority_refs"] = statute_pattern[:5]

        _save_research_queue(queue)
        return {"ok": True, "method": method_id, "state": state, "status": "draft",
                "message": f"Agent researched {method_id} in {state_name} — draft submitted for review"}
    else:
        # Agent failed — reset to unmapped
        item["status"] = "unmapped"
        _save_research_queue(queue)
        return {"ok": False, "method": method_id, "state": state,
                "message": "Agent research failed — item returned to queue"}


@agent_scheduler.post("/run/deadline-check")
async def run_deadline_check():
    """Check all active workflows for approaching deadlines and create alerts."""
    from strategy_engine import strategy_engine
    import httpx

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get("http://localhost:8001/api/glrs/strategy/dashboard/deadlines")
            if resp.status_code == 200:
                data = resp.json()
                urgent = data.get("urgent", 0)
                warning = data.get("warning", 0)

                # Log to audit if there are urgent alerts
                if urgent > 0:
                    from mongodb_core import get_db
                    db = get_db()
                    if db is not None:
                        await db.audit_log.insert_one({
                            "entity_type": "system",
                            "entity_id": "deadline_monitor",
                            "action": "deadline_alert",
                            "details": {"urgent": urgent, "warning": warning,
                                       "total": data.get("total", 0)},
                            "created_at": datetime.now(timezone.utc).isoformat(),
                        })

                return {"ok": True, "urgent": urgent, "warning": warning,
                        "total": data.get("total", 0)}
    except Exception as e:
        return {"ok": False, "error": str(e)}


@agent_scheduler.get("/status")
async def get_scheduler_status():
    """Get the current status of the scheduler and last run times."""
    from case_status_flags import _load_research_queue

    queue = _load_research_queue()
    unmapped_high = sum(1 for e in queue if e.get("status") == "unmapped" and e.get("priority") == "high")
    unmapped_low = sum(1 for e in queue if e.get("status") == "unmapped" and e.get("priority") != "high")
    in_progress = sum(1 for e in queue if e.get("status") == "in_progress")
    drafts = sum(1 for e in queue if e.get("status") == "draft")
    approved = sum(1 for e in queue if e.get("status") == "approved")

    return {
        "research_queue": {
            "unmapped_high": unmapped_high,
            "unmapped_low": unmapped_low,
            "in_progress": in_progress,
            "drafts_pending_review": drafts,
            "approved": approved,
        },
        "note": "Call POST /run/research-next to process the next item. Call POST /run/deadline-check to scan deadlines.",
    }
