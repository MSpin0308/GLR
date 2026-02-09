"""Session TTL & Workspace Watchdog — Prevents stale sessions and workspace bloat"""

import os
import json
import shutil
import logging
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path

logger = logging.getLogger(__name__)

CONFIG_DIR = os.path.expanduser("~/.clawdbot")
WEDNESDAY_WS = os.path.expanduser("~/clawd")
ARCHIVE_DIR = os.path.join(WEDNESDAY_WS, "archive-auto")

# Configurable limits
SESSION_TTL_HOURS = 24
MAX_WORKSPACE_FILES = 14
MAX_WORKSPACE_CHARS = 22000
PROTECTED_FILES = {
    "IDENTITY.md", "SOUL.md", "DOCTRINE-V1.md", "CHARTER.md",
    "SYSTEM-STATUS.md", "MEMORY-GOVERNOR.md", "AGENTS.md", "HEARTBEAT.md",
    "COMMISSION-GOVERNANCE.md", "VAULT-STRUCTURE-V1.1.md", "TOOLS.md", "USER.md"
}


def check_session_ttl():
    """Check all agent sessions and expire those older than TTL"""
    agents_dir = os.path.join(CONFIG_DIR, "agents")
    if not os.path.isdir(agents_dir):
        return []

    expired = []
    now_ms = int(time.time() * 1000)
    ttl_ms = SESSION_TTL_HOURS * 3600 * 1000

    for agent_id in os.listdir(agents_dir):
        sessions_file = os.path.join(agents_dir, agent_id, "sessions", "sessions.json")
        if not os.path.exists(sessions_file):
            continue

        try:
            with open(sessions_file, 'r') as f:
                sessions = json.load(f)

            modified = False
            for sid, sess in list(sessions.items()):
                updated_at = sess.get("updatedAt", 0)
                if updated_at and (now_ms - updated_at) > ttl_ms:
                    # Session expired — reset systemSent so prompt refreshes
                    if sess.get("systemSent", False):
                        sess["systemSent"] = False
                        modified = True
                        expired.append({"agent": agent_id, "session": sid,
                                        "age_hours": round((now_ms - updated_at) / 3600000, 1)})

            if modified:
                with open(sessions_file, 'w') as f:
                    json.dump(sessions, f)

        except Exception as e:
            logger.error(f"Session TTL check failed for {agent_id}: {e}")

    return expired


def check_workspace_budget():
    """Check Wednesday's workspace stays within budget"""
    if not os.path.isdir(WEDNESDAY_WS):
        return {"ok": True}

    md_files = [f for f in os.listdir(WEDNESDAY_WS) if f.endswith('.md')]
    total_chars = 0
    file_sizes = {}
    for f in md_files:
        path = os.path.join(WEDNESDAY_WS, f)
        size = os.path.getsize(path)
        file_sizes[f] = size
        total_chars += size

    result = {
        "file_count": len(md_files),
        "total_chars": total_chars,
        "over_file_limit": len(md_files) > MAX_WORKSPACE_FILES,
        "over_char_limit": total_chars > MAX_WORKSPACE_CHARS,
        "archived": []
    }

    # Auto-archive if over limits
    if len(md_files) > MAX_WORKSPACE_FILES or total_chars > MAX_WORKSPACE_CHARS:
        os.makedirs(ARCHIVE_DIR, exist_ok=True)

        # Sort by size (largest unprotected files first)
        candidates = [(f, s) for f, s in file_sizes.items() if f not in PROTECTED_FILES]
        candidates.sort(key=lambda x: x[1], reverse=True)

        for fname, fsize in candidates:
            if len(md_files) <= MAX_WORKSPACE_FILES and total_chars <= MAX_WORKSPACE_CHARS:
                break
            src = os.path.join(WEDNESDAY_WS, fname)
            dst = os.path.join(ARCHIVE_DIR, fname)
            shutil.move(src, dst)
            md_files.remove(fname)
            total_chars -= fsize
            result["archived"].append(fname)
            logger.info(f"Workspace watchdog archived: {fname} ({fsize} bytes)")

    return result


def run_watchdog():
    """Run all watchdog checks — called by background task"""
    results = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "session_ttl": {},
        "workspace": {}
    }

    # 1. Session TTL
    expired = check_session_ttl()
    results["session_ttl"] = {
        "expired_count": len(expired),
        "expired_sessions": expired
    }

    # 2. Workspace budget
    ws_result = check_workspace_budget()
    results["workspace"] = ws_result

    if expired:
        logger.info(f"Watchdog: expired {len(expired)} stale sessions")
    if ws_result.get("archived"):
        logger.info(f"Watchdog: archived {len(ws_result['archived'])} files from workspace")

    return results
