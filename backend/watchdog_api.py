"""Watchdog API — Session TTL enforcement + workspace budget monitoring"""

import asyncio
import logging
from fastapi import APIRouter
from session_watchdog import run_watchdog, check_session_ttl, check_workspace_budget, SESSION_TTL_HOURS

logger = logging.getLogger(__name__)

watchdog_router = APIRouter(prefix="/api/mission/watchdog")


@watchdog_router.get("/status")
async def get_watchdog_status():
    """Run watchdog checks and return status"""
    return run_watchdog()


@watchdog_router.post("/force-expire")
async def force_expire_sessions():
    """Force expire all stale sessions immediately"""
    expired = check_session_ttl()
    return {"ok": True, "expired": expired, "ttl_hours": SESSION_TTL_HOURS}


@watchdog_router.get("/workspace")
async def get_workspace_status():
    """Check workspace budget without auto-archiving"""
    import os
    ws = os.path.expanduser("~/clawd")
    md_files = [f for f in os.listdir(ws) if f.endswith('.md')]
    total = sum(os.path.getsize(os.path.join(ws, f)) for f in md_files)
    return {
        "files": len(md_files),
        "total_chars": total,
        "max_files": 14,
        "max_chars": 22000,
        "healthy": len(md_files) <= 14 and total <= 22000
    }


async def watchdog_background_loop():
    """Background loop — runs every 6 hours to enforce session TTL and workspace budget"""
    logger.info("[watchdog] Background loop started (interval: 6 hours)")
    while True:
        await asyncio.sleep(6 * 3600)  # Every 6 hours
        try:
            result = run_watchdog()
            expired = result.get("session_ttl", {}).get("expired_count", 0)
            archived = len(result.get("workspace", {}).get("archived", []))
            if expired or archived:
                logger.info(f"[watchdog] Expired {expired} sessions, archived {archived} files")
        except Exception as e:
            logger.error(f"[watchdog] Error: {e}")
